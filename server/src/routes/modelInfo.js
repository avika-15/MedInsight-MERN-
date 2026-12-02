'use strict';

const express = require('express');
const path    = require('path');
const fs      = require('fs');

const router = express.Router();

/**
 * GET /api/model-info
 * Returns model metadata.
 * Reads model_config.json from the stub directory (dev) or returns a
 * static description if the stub config is not found.
 */
router.get('/', (req, res) => {
  // Priority: locally trained model config, then stub
  const localConfig = path.join('D:', 'medinsight_model', 'model_config.json');
  const stubConfigPath = path.join(
    __dirname, '..', '..', '..', '..', 'models', 'stub', 'model_config.json'
  );

  const candidates = process.env.HF_MODEL_REPO === '__local__'
    ? [localConfig, stubConfigPath]
    : [stubConfigPath, localConfig];

  for (const cfgPath of candidates) {
    if (fs.existsSync(cfgPath)) {
      try {
        const config = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        return res.json({
          ...config,
          hf_repo: process.env.HF_MODEL_REPO || '__local__',
          status: 'ready',
        });
      } catch (_) {}
    }
  }

  // Fallback: return static description
  res.json({
    model_architecture: process.env.HF_MODEL_REPO === '__stub__' ? 'stub' : 'unknown',
    num_classes:        3,
    classes:            ['COVID', 'Normal', 'Viral_Pneumonia'],
    input_size:         [224, 224],
    hf_repo:            process.env.HF_MODEL_REPO || '',
    test_metrics:       {},
    status:             'ready',
  });
});

module.exports = router;
