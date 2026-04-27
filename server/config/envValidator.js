/**
 * Environment Variable Validation
 * Ensures all required environment variables are set before starting server
 * Prevents runtime crashes due to missing configuration
 */

const REQUIRED_ENV_VARS = {
  // Database
  DATABASE_URL: {
    required: true,
    pattern: /^postgresql:\/\/[^:]+:[^@]+@[^:]+:\d+\/\w+$/,
    description: 'PostgreSQL connection string'
  },
  
  // Security
  JWT_SECRET: {
    required: true,
    minLength: 32,
    description: 'Secret key for JWT signing (minimum 32 characters)'
  },
  
  // M-Pesa Integration
  MPESA_CONSUMER_KEY: {
    required: true,
    minLength: 10,
    description: 'Safaricom M-Pesa API consumer key'
  },
  MPESA_CONSUMER_SECRET: {
    required: true,
    minLength: 10,
    description: 'Safaricom M-Pesa API consumer secret'
  },
  MPESA_PASSKEY: {
    required: true,
    minLength: 10,
    description: 'M-Pesa passkey for STK push'
  },
  MPESA_SHORTCODE: {
    required: true,
    pattern: /^\d{5,6}$/,
    description: 'M-Pesa shortcode (5-6 digits)'
  },
  
  // Application
  NODE_ENV: {
    required: true,
    allowedValues: ['development', 'production', 'test'],
    description: 'Application environment'
  },
  PORT: {
    required: false,
    defaultValue: '3001',
    pattern: /^\d+$/,
    description: 'Server port (default: 3001)'
  },
  
  // Frontend URL (for CORS)
  FRONTEND_URL: {
    required: true,
    pattern: /^https?:\/\/.+/,
    description: 'Frontend application URL'
  },
  
  // Optional: Sentry for error tracking
  SENTRY_DSN: {
    required: false,
    pattern: /^https:\/\/[^@]+@[^/]+\/\d+$/,
    description: 'Sentry DSN for error tracking (optional)'
  },
  
  // Optional: Redis for caching
  REDIS_URL: {
    required: false,
    pattern: /^redis:\/\/.+/,
    description: 'Redis connection URL (optional)'
  }
};

/**
 * Validates environment variables
 * @returns {Object} Validation result
 */
function validateEnv() {
  const errors = [];
  const warnings = [];
  const config = {};

  for (const [key, rules] of Object.entries(REQUIRED_ENV_VARS)) {
    const value = process.env[key];

    // Check if required
    if (rules.required && !value) {
      errors.push({
        variable: key,
        message: `${key} is required but not set`,
        description: rules.description
      });
      continue;
    }

    // Use default if not set and not required
    if (!value && rules.defaultValue) {
      config[key] = rules.defaultValue;
      warnings.push({
        variable: key,
        message: `${key} not set, using default: ${rules.defaultValue}`,
        description: rules.description
      });
      continue;
    }

    // Skip validation if not required and not set
    if (!value && !rules.required) {
      continue;
    }

    // Validate pattern
    if (rules.pattern && !rules.pattern.test(value)) {
      errors.push({
        variable: key,
        message: `${key} format is invalid`,
        description: rules.description,
        currentValue: maskSecret(value),
        expectedPattern: rules.pattern.toString()
      });
      continue;
    }

    // Validate minimum length
    if (rules.minLength && value.length < rules.minLength) {
      errors.push({
        variable: key,
        message: `${key} must be at least ${rules.minLength} characters`,
        description: rules.description,
        currentLength: value.length
      });
      continue;
    }

    // Validate allowed values
    if (rules.allowedValues && !rules.allowedValues.includes(value)) {
      errors.push({
        variable: key,
        message: `${key} must be one of: ${rules.allowedValues.join(', ')}`,
        description: rules.description,
        currentValue: value
      });
      continue;
    }

    // Store valid value
    config[key] = value;
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    config
  };
}

/**
 * Masks sensitive values in logs
 * @param {string} value 
 * @returns {string}
 */
function maskSecret(value) {
  if (!value || value.length < 8) return '***';
  return value.substring(0, 4) + '****' + value.substring(value.length - 4);
}

/**
 * Gets environment variable with validation
 * @param {string} key 
 * @param {boolean} required 
 * @returns {string}
 */
function getEnv(key, required = true) {
  const value = process.env[key];
  
  if (required && !value) {
    console.error(`❌ FATAL: Environment variable ${key} is required but not set`);
    console.error(`   Description: ${REQUIRED_ENV_VARS[key]?.description || 'No description available'}`);
    process.exit(1);
  }
  
  return value;
}

/**
 * Prints validation report
 * @param {Object} result 
 */
function printValidationReport(result) {
  console.log('\n========================================');
  console.log('🔐 Environment Variable Validation');
  console.log('========================================\n');

  if (result.errors.length > 0) {
    console.error('❌ ERRORS (Server will not start):\n');
    result.errors.forEach((error, index) => {
      console.error(`  ${index + 1}. ${error.variable}`);
      console.error(`     Message: ${error.message}`);
      console.error(`     Description: ${error.description}`);
      if (error.currentValue) {
        console.error(`     Current Value: ${error.currentValue}`);
      }
      if (error.expectedPattern) {
        console.error(`     Expected Pattern: ${error.expectedPattern}`);
      }
      console.error('');
    });
  }

  if (result.warnings.length > 0) {
    console.warn('⚠️  WARNINGS:\n');
    result.warnings.forEach((warning, index) => {
      console.warn(`  ${index + 1}. ${warning.variable}`);
      console.warn(`     ${warning.message}`);
      console.warn(`     Description: ${warning.description}`);
      console.warn('');
    });
  }

  if (result.valid && result.errors.length === 0) {
    console.log('✅ All required environment variables are set correctly!\n');
    console.log('📋 Configuration Summary:');
    console.log(`   NODE_ENV: ${result.config.NODE_ENV || process.env.NODE_ENV}`);
    console.log(`   PORT: ${result.config.PORT || process.env.PORT || 3001}`);
    console.log(`   FRONTEND_URL: ${result.config.FRONTEND_URL || process.env.FRONTEND_URL}`);
    console.log(`   DATABASE_URL: ${maskSecret(result.config.DATABASE_URL || process.env.DATABASE_URL)}`);
    console.log('');
  }

  console.log('========================================\n');
}

module.exports = {
  validateEnv,
  getEnv,
  printValidationReport,
  maskSecret,
  REQUIRED_ENV_VARS
};
