/**
 * Rate Limiting Middleware
 * Prevents DDoS attacks and API abuse
 * Different limits for different endpoint types
 */

const rateLimit = require('express-rate-limit');

// General API rate limiter - 100 requests per 15 minutes per IP
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'throttled',
      diagnostics: 'Too many requests from this IP, please try again later.'
    }]
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  },
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/health' || req.path === '/api/health';
  }
});

// Strict rate limiter for authentication endpoints - 10 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: {
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'security',
      diagnostics: 'Too many authentication attempts from this IP. Please try again after 15 minutes.'
    }]
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// FHIR bundle processing limiter - 50 bundles per 15 minutes
// FHIR bundles can be resource-intensive to process
const fhirLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 FHIR requests per windowMs
  message: {
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'throttled',
      diagnostics: 'FHIR request limit exceeded. Please try again later.'
    }]
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// Payment processing limiter - 20 requests per 15 minutes
// Payments should be more strictly limited to prevent abuse
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 payment requests per windowMs
  message: {
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'throttled',
      diagnostics: 'Payment request limit exceeded. Please try again later.'
    }]
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// Clinical event creation limiter - 30 requests per 15 minutes
// Prevents spam of clinical events
const clinicalEventLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 clinical event creations per windowMs
  message: {
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'throttled',
      diagnostics: 'Clinical event creation limit exceeded. Please try again later.'
    }]
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

module.exports = {
  generalLimiter,
  authLimiter,
  fhirLimiter,
  paymentLimiter,
  clinicalEventLimiter
};
