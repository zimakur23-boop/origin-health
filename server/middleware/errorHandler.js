/**
 * Error Handling Middleware
 * Centralized error handling for ORIGIN API
 */

const { logger } = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  // Log error
  logger.error('API Error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip
  });

  // Default error response
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error: ' + message;
  }

  if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized: ' + message;
  }

  if (err.name === 'ForbiddenError') {
    statusCode = 403;
    message = 'Forbidden: ' + message;
  }

  if (err.name === 'NotFoundError') {
    statusCode = 404;
    message = 'Not Found: ' + message;
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production') {
    if (statusCode === 500) {
      message = 'Internal Server Error';
    }
  }

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = { errorHandler };
