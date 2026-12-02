'use strict';

const express    = require('express');
const multer     = require('multer');
const path       = require('path');
const fs         = require('fs');
const os         = require('os');
const { v4: uuidv4 } = require('uuid');

const { runPrediction } = require('../utils/mlRunner');
const Prediction        = require('../models/Prediction');

const router = express.Router();

// ── Multer — store upload in OS temp dir, validate type & size ──────────────
const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg'];
    if (!allowed.includes(file.mimetype)) {
      return cb(Object.assign(new Error('Only PNG and JPEG images are accepted.'), { status: 400 }));
    }
    cb(null, true);
  },
});

/**
 * POST /api/predict
 * multipart/form-data, field: file (PNG or JPEG, max 10 MB)
 *
 * Flow:
 *   1. Multer validates & saves file to OS tmp
 *   2. Node spawns Python ML script with the temp file path
 *   3. Python loads model, runs inference, prints JSON
 *   4. Node parses result, saves to MongoDB, returns JSON to client
 */
router.post('/', upload.single('file'), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded. Use field name "file".' });
  }

  const hfRepo = process.env.HF_MODEL_REPO || '';
  if (!hfRepo) {
    // Clean up the temp file
    try { fs.unlinkSync(req.file.path); } catch (_) {}
    return res.status(503).json({
      error: 'HF_MODEL_REPO environment variable not set. See server/.env.example.',
    });
  }

  try {
    // The file is already at req.file.path (temp location)
    // Rename it with the original extension so Python/PIL can detect format
    const ext      = path.extname(req.file.originalname || '.jpg').toLowerCase() || '.jpg';
    const tmpPath  = req.file.path + ext;
    fs.renameSync(req.file.path, tmpPath);

    // Run ML inference (Python subprocess)
    const result = await runPrediction(tmpPath);
    // Note: mlRunner cleans up tmpPath after the subprocess exits

    // Persist to MongoDB (non-blocking — don't fail the response if DB is down)
    const doc = {
      predicted_class:    result.predicted_class,
      confidence:         result.confidence,
      probabilities:      result.probabilities,
      model_architecture: result.model_architecture,
      filename:           req.file.originalname || 'upload',
      file_size_bytes:    req.file.size,
    };

    try {
      await Prediction.create(doc);
    } catch (dbErr) {
      // DB may be unavailable — log but don't break the response
      console.warn('[Predict] Failed to save to MongoDB:', dbErr.message);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
