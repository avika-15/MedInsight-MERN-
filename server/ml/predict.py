#!/usr/bin/env python3
"""
ML prediction bridge for MedInsight MERN.

Called by Node.js via child_process.spawn().
Reads image bytes from stdin, runs inference, prints JSON to stdout.

Usage:
  python ml/predict.py <model_repo_or_stub> <temp_image_path>

The script loads the model ONCE per process invocation.
For production, consider running this as a persistent sidecar process
(the Node server can communicate via stdin/stdout protocol).

Environment:
  HF_MODEL_REPO — Hugging Face repo ID, or '__stub__' for dev stub
"""

import json
import os
import sys
import io
import logging

logging.basicConfig(level=logging.WARNING)  # Suppress TF noise to stderr only


def _vgg16_preprocess(img):
    import numpy as np
    img = img.astype('float32')
    img = img[..., ::-1]           # RGB -> BGR
    img[..., 0] -= 103.939
    img[..., 1] -= 116.779
    img[..., 2] -= 123.68
    return img


def _densenet_preprocess(img):
    import numpy as np
    img = img.astype('float32') / 255.0
    mean = [0.485, 0.456, 0.406]
    std  = [0.229, 0.224, 0.225]
    img = (img - mean) / std
    return img


def _efficientnet_preprocess(img):
    img = img.astype('float32')
    img /= 127.5
    img -= 1.0
    return img

# MobileNetV2 uses same [-1, 1] scaling as EfficientNet
def _mobilenetv2_preprocess(img):
    img = img.astype('float32')
    img /= 127.5
    img -= 1.0
    return img


PREPROCESS = {
    'vgg16':          _vgg16_preprocess,
    'resnet50':       _vgg16_preprocess,
    'densenet121':    _densenet_preprocess,
    'efficientnetb0': _efficientnet_preprocess,
    'mobilenetv2':    _mobilenetv2_preprocess,
}


def load_stub():
    """Load random-weight stub model for development."""
    import tensorflow as tf

    script_dir = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.join(script_dir, '..', '..', '..', 'models', 'stub', 'model.keras'),
        os.path.join(script_dir, '..', 'stub', 'model.keras'),
    ]
    model_path = None
    for c in candidates:
        if os.path.exists(c):
            model_path  = os.path.abspath(c)
            config_path = os.path.join(os.path.dirname(model_path), 'model_config.json')
            break

    if model_path is None:
        raise FileNotFoundError(
            'Stub model not found. Run: python scripts/create_stub_model.py '
            'in the MedInsight root directory.'
        )

    model = tf.keras.models.load_model(model_path)
    with open(config_path) as f:
        import json as _json
        config = _json.load(f)
    return model, config


def load_local(local_path):
    """Load a locally trained model from an explicit file path."""
    import tensorflow as tf

    model_path  = local_path
    config_path = os.path.join(os.path.dirname(local_path), 'model_config.json')

    if not os.path.exists(model_path):
        raise FileNotFoundError(f'Local model not found: {model_path}')
    if not os.path.exists(config_path):
        raise FileNotFoundError(f'Config not found: {config_path}')

    model = tf.keras.models.load_model(model_path)
    with open(config_path) as f:
        import json as _json
        config = _json.load(f)
    return model, config


def load_from_hub(hf_repo):
    """Download model from Hugging Face Hub and load it."""
    import tensorflow as tf
    from huggingface_hub import hf_hub_download
    import json as _json

    cache_dir = '/tmp/medinsight_mern_model_cache'
    model_path  = hf_hub_download(repo_id=hf_repo, filename='model.keras',      cache_dir=cache_dir)
    config_path = hf_hub_download(repo_id=hf_repo, filename='model_config.json', cache_dir=cache_dir)

    model = tf.keras.models.load_model(model_path)
    with open(config_path) as f:
        config = _json.load(f)
    return model, config


def run_predict(image_path, hf_repo):
    import numpy as np
    from PIL import Image

    # Load model
    if hf_repo == '__stub__':
        model, config = load_stub()
    elif hf_repo == '__local__':
        local_path = os.environ.get('LOCAL_MODEL_PATH', r'D:\medinsight_model\model.keras')
        model, config = load_local(local_path)
    else:
        model, config = load_from_hub(hf_repo)

    architecture = config.get('model_architecture', 'densenet121')
    input_size   = tuple(config.get('input_size', [224, 224]))
    classes      = config.get('classes', ['COVID', 'Normal', 'Viral_Pneumonia'])

    preprocess_fn = PREPROCESS.get(architecture, _densenet_preprocess)

    # Load and preprocess image
    img = Image.open(image_path).convert('RGB')
    img = img.resize(input_size, Image.LANCZOS)
    img_array = np.array(img, dtype='float32')
    img_array = preprocess_fn(img_array)
    img_array = np.expand_dims(img_array, axis=0)

    # Inference
    raw_probs = model.predict(img_array, verbose=0)[0]

    prob_list = [
        {'class_name': cls, 'probability': float(p)}
        for cls, p in zip(classes, raw_probs)
    ]
    prob_list.sort(key=lambda x: x['probability'], reverse=True)

    result = {
        'predicted_class':    prob_list[0]['class_name'],
        'confidence':         prob_list[0]['probability'],
        'probabilities':      prob_list,
        'model_architecture': architecture,
        'disclaimer':         (
            'This is an educational research prototype. '
            'Results must NOT be used for clinical diagnosis or medical decision-making.'
        ),
    }
    return result


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(json.dumps({'error': 'Usage: predict.py <hf_repo> <image_path>'}))
        sys.exit(1)

    hf_repo    = sys.argv[1]
    image_path = sys.argv[2]

    try:
        result = run_predict(image_path, hf_repo)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({'error': str(e)}))
        sys.exit(1)
