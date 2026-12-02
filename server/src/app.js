'use strict';

const express    = require('express');
const cors       = require('cors');
const path       = require('path');

const healthRouter     = require('./routes/health');
const predictRouter    = require('./routes/predict');
const historyRouter    = require('./routes/history');
const modelInfoRouter  = require('./routes/modelInfo');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// ── CORS ────────────────────────────────────────────────────────────────────
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const allowedOrigins = [frontendUrl, 'http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (curl, Postman, server-to-server)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Body parsers ─────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/health',     healthRouter);
app.use('/api/predict',    predictRouter);
app.use('/api/history',    historyRouter);
app.use('/api/model-info', modelInfoRouter);

// Root redirect to health
app.get('/', (req, res) => res.redirect('/api/health'));

// ── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
