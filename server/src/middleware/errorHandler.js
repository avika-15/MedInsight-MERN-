'use strict';

/**
 * Global Express error handler.
 * Catches errors forwarded via next(err).
 */
function errorHandler(err, req, res, next) {
  const status  = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Error] ${status} ${req.method} ${req.path} — ${message}`);
    if (status === 500) console.error(err.stack);
  }

  res.status(status).json({ error: message });
}

module.exports = { errorHandler };
