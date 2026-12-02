'use strict';

const mongoose = require('mongoose');

/**
 * Stores each prediction result in MongoDB.
 * This is the "M" in MERN — persistent prediction history.
 */
const classProbabilitySchema = new mongoose.Schema({
  class_name:  { type: String, required: true },
  probability: { type: Number, required: true },
}, { _id: false });

const predictionSchema = new mongoose.Schema({
  predicted_class:    { type: String, required: true },
  confidence:         { type: Number, required: true, min: 0, max: 1 },
  probabilities:      { type: [classProbabilitySchema], required: true },
  model_architecture: { type: String, default: 'unknown' },
  filename:           { type: String, default: 'upload' },
  file_size_bytes:    { type: Number },
  disclaimer: {
    type: String,
    default: 'This is an educational research prototype. Results must NOT be used for clinical diagnosis.',
  },
}, {
  timestamps: true,   // adds createdAt, updatedAt automatically
});

// Index for chronological history queries
predictionSchema.index({ createdAt: -1 });

const Prediction = mongoose.model('Prediction', predictionSchema);

module.exports = Prediction;
