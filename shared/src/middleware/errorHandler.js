const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error';

  res.status(status).json({ status: 'error', message });
};

const notFound = (req, res) => {
  res.status(404).json({ status: 'error', message: `Route ${req.path} not found` });
};

module.exports = { errorHandler, notFound };
