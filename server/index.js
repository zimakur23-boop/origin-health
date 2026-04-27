/**
 * ORIGIN API Server
 * Payment Orchestration + Hospital Integration + Abuse Prevention
 * Production-Ready with Security Hardening
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

// Environment validation
const { validateEnv, printValidationReport } = require('./config/envValidator');

// Security middleware
const { 
  generalLimiter, 
  authLimiter, 
  paymentLimiter, 
  clinicalEventLimiter 
} = require('./middleware/rateLimiter');

// Routes
const paymentRoutes = require('./routes/payments');
const subscriptionRoutes = require('./routes/subscriptions');
const hospitalRoutes = require('./routes/hospitals');
const auditRoutes = require('./routes/audit');
const webhookRoutes = require('./routes/webhooks');
const originRoutes = require('./routes/origin');
const apiRoutes = require('./routes/api');
const fhirRoutes = require('./routes/fhir');
const clinicalEventRoutes = require('./routes/clinicalEvents');
const labIntegrationRoutes = require('./routes/labIntegration');

// Utilities
const { logger } = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');
const { testConnection } = require('./config/database');

// Validate environment before starting
const envValidation = validateEnv();
printValidationReport(envValidation);

if (!envValidation.valid) {
  console.error('❌ Server startup failed due to environment validation errors');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:3000'],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// General rate limiting
app.use(generalLimiter);

// Specific endpoint rate limiting
app.use('/api/auth', authLimiter);
app.use('/api/payments', paymentLimiter);
app.use('/api/clinical-events', clinicalEventLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health checks
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    service: 'ORIGIN Health API'
  });
});

app.get('/api/health', async (req, res) => {
  try {
    // Test database connection
    const dbHealthy = await testConnection();
    
    res.json({ 
      status: dbHealthy ? 'healthy' : 'degraded', 
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
      database: dbHealthy ? 'connected' : 'disconnected'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// API Routes
app.use('/api/payments', paymentRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/origin', originRoutes);
app.use('/api/clinical-events', clinicalEventRoutes);
app.use('/api/fhir', fhirRoutes);
app.use('/api/v1/lab', labIntegrationRoutes); // Lab integration API
app.use('/api', apiRoutes); // Production API v1

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
  logger.info(`🚀 ORIGIN API Server running on port ${PORT}`);
  logger.info(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
