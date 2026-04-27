/**
 * Database Configuration - FREE TIER OPTIMIZED
 * Supports: Railway, Render, Supabase, Neon (all have free tiers)
 */

const { Pool } = require('pg');

// Determine which database to use based on environment
const getDatabaseConfig = () => {
  // Priority 1: Railway (FREE $5/month credit)
  if (process.env.RAILWAY_PRIVATE_DOMAIN) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    };
  }

  // Priority 2: Render (FREE - auto-sleeps after 15min)
  if (process.env.RENDER) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    };
  }

  // Priority 3: Supabase (FREE - 500MB storage)
  if (process.env.SUPABASE_DATABASE_URL) {
    return {
      connectionString: process.env.SUPABASE_DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    };
  }

  // Priority 4: Neon (FREE - 1GB storage)
  if (process.env.NEON_DATABASE_URL) {
    return {
      connectionString: process.env.NEON_DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    };
  }

  // Fallback: Local development
  return {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'origin_health',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password'
  };
};

const pool = new Pool(getDatabaseConfig());

// Connection testing (useful for health checks)
const testConnection = async () => {
  try {
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();
    console.log('✅ Database connected');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

// Run migrations programmatically (useful for free tiers without CLI access)
const runMigrations = async () => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const migrationPath = path.join(__dirname, '..', 'database', 'migrations', '001_initial_schema.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.log('⚠️ No migrations found at:', migrationPath);
      return;
    }

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Split by semicolon to run statements individually
    const statements = migrationSQL.split(';').filter(s => s.trim().length > 0);
    
    const client = await pool.connect();
    
    for (const statement of statements) {
      try {
        await client.query(statement);
      } catch (err) {
        // Ignore errors for CREATE EXTENSION (may already exist)
        if (!statement.includes('CREATE EXTENSION')) {
          console.error('Migration error:', err.message);
        }
      }
    }
    
    client.release();
    console.log('✅ Database migrations completed');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
  }
};

module.exports = { pool, testConnection, runMigrations };
