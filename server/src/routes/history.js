'use strict';

const express    = require('express');
const Prediction = require('../models/Prediction');

const router = express.Router();

/**
 * GET /api/history
 * Returns the last N predictions stored in MongoDB.
 * Query params:
 *   limit  — max records to return (default 20, max 100)
 *   page   — 1-based page number (default 1)
 */
router.get('/', async (req, res, next) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit)  || 20, 100);
    const page   = Math.max(parseInt(req.query.page)   || 1,  1);
    const skip   = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Prediction.find({}, '-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Prediction.countDocuments(),
    ]);

    res.json({
      total,
      page,
      limit,
      items,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/history/:id
 * Delete a single prediction record.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const doc = await Prediction.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Record not found.' });
    res.json({ message: 'Deleted.', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/history
 * Clear all prediction history.
 */
router.delete('/', async (req, res, next) => {
  try {
    await Prediction.deleteMany({});
    res.json({ message: 'All history cleared.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
