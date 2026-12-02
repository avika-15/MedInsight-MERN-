'use strict';

const express  = require('express');
const mongoose = require('mongoose');
const router   = express.Router();

/**
 * GET /api/health
 * Returns service health, MongoDB connection state, and model config (if available).
 *
 * Compatible with the same response shape the original FastAPI backend used,
 * so the React frontend works without changes.
 */
router.get('/', async (req, res) => {
  const dbState = mongoose.connection.readyState;
  // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const dbStatus = ['disconnected', 'connected', 'connecting', 'disconnecting'][dbState] || 'unknown';

  // The model is loaded on-demand per request (Python subprocess).
  // We report model_loaded: true as long as the HF_MODEL_REPO env var is set.
  const hfRepo    = process.env.HF_MODEL_REPO || '';
  const modelReady = hfRepo.length > 0;

  res.json({
    status:             'ok',
    model_loaded:       modelReady,
    model_architecture: 'see /api/model-info',
    version:            '1.0.0',
    db:                 dbStatus,
    stack:              'MERN',
  });
});

module.exports = router;
