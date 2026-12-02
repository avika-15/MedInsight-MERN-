'use strict';

require('dotenv').config();
const app      = require('./app');
const mongoose = require('mongoose');

const PORT        = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medinsight';

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`[DB] Connected to MongoDB: ${MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')}`);
  } catch (err) {
    console.error('[DB] MongoDB connection failed:', err.message);
    console.warn('[DB] Starting without MongoDB — prediction history will not be persisted.');
  }

  app.listen(PORT, () => {
    console.log(`[Server] MedInsight MERN backend running on port ${PORT}`);
    console.log(`[Server] Health check: http://localhost:${PORT}/api/health`);
  });
}

start();
