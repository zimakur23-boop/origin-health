/**
 * ORIGIN Database Connection
 * PostgreSQL with connection pooling
 */

const { Pool } = require('pg');
const { logger } = require('../utils/logger');

// Database configuration
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'origin_db',
  user: process.env.DB_USER || 'origin_user',
  password: process.env.DB_PASSWORD || '',
  
  // Connection pool settings
  max: 20, // Maximum number of clients in pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return error after 2 seconds if connection not established
  
  // SSL in production
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: false // Set to true with proper CA cert in production
  } : false
});

// Log pool events
pool.on('connect', (client) => {
  logger.debug('New client connected to database');
});

pool.on('error', (err, client) => {
  logger.error('Unexpected database error:', err);
});

/**
 * Execute a single query
 */
async function query(text, params) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('Executed query', { 
      text: text.substring(0, 100), 
      duration: `${duration}ms`,
      rows: result.rowCount 
    });
    return result;
  } catch (error) {
    logger.error('Database query failed:', { 
      error: error.message, 
      text: text.substring(0, 100) 
    });
    throw error;
  }
}

/**
 * Get a client for transactions
 */
async function getClient() {
  const client = await pool.connect();
  const query = client.query;
  const release = client.release;

  // Log slow queries
  client.query = (...args) => {
    client.lastQuery = args;
    return query.apply(client, args);
  };

  client.release = () => {
    client.query = query;
    client.release = release;
    return release.apply(client);
  };

  return client;
}

/**
 * Execute a transaction
 */
async function transaction(callback) {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Check database health
 */
async function healthCheck() {
  try {
    const result = await query('SELECT NOW()');
    return {
      healthy: true,
      timestamp: result.rows[0].now
    };
  } catch (error) {
    return {
      healthy: false,
      error: error.message
    };
  }
}

/**
 * Close all connections
 */
async function close() {
  await pool.end();
  logger.info('Database pool closed');
}

module.exports = {
  pool,
  query,
  getClient,
  transaction,
  healthCheck,
  close
};
