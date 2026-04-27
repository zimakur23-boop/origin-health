/**
 * Multi-Factor Authentication Service
 * O-Pin implementation with Argon2 hashing
 * Compliant with DHA 2026 MFA requirements
 */

const argon2 = require('argon2');
const crypto = require('crypto');
const { pool } = require('../config/database');
const { auditLedger } = require('./auditLedger');

class MFAService {
  constructor() {
    // Argon2 configuration (high security for health data)
    this.argonConfig = {
      type: argon2.argon2id, // Most secure variant
      memoryCost: 65536,      // 64 MB
      timeCost: 3,            // 3 iterations
      parallelism: 4,         // 4 parallel threads
      hashLength: 32          // 256-bit hash
    };
    
    // Session configuration
    this.SESSION_DURATION = 4 * 60 * 60 * 1000; // 4 hours (hospital visit duration)
    this.MAX_FAILED_ATTEMPTS = 3;
    this.LOCKOUT_DURATION = 60 * 60 * 1000; // 1 hour
  }

  /**
   * Hash a new O-Pin using Argon2
   * @param {string} pin - 4-digit PIN
   * @returns {Promise<string>} Argon2 hash
   */
  async hashPin(pin) {
    try {
      // Validate PIN format
      if (!/^\d{4}$/.test(pin)) {
        throw new Error('PIN must be exactly 4 digits');
      }
      
      // Hash with Argon2
      const hash = await argon2.hash(pin, this.argonConfig);
      return hash;
      
    } catch (error) {
      console.error('Error hashing PIN:', error);
      throw new Error('Failed to secure PIN');
    }
  }

  /**
   * Verify O-Pin against stored hash
   * @param {string} pin - User entered PIN
   * @param {string} hash - Stored Argon2 hash
   * @param {string} patientUPI - For audit logging
   * @param {string} deviceId - Device attempting verification
   * @returns {Promise<boolean>} Verification result
   */
  async verifyPin(pin, hash, patientUPI, deviceId) {
    try {
      // Check if account is locked
      const lockStatus = await this.isAccountLocked(patientUPI);
      if (lockStatus.locked) {
        await auditLedger.logEvent(
          'AUTH_ATTEMPT_LOCKED',
          patientUPI,
          deviceId,
          { 
            reason: 'Account temporarily locked',
            unlockTime: lockStatus.unlockTime
          },
          'Patient',
          patientUPI
        );
        throw new Error(`Account locked. Try again after ${lockStatus.unlockTime}`);
      }
      
      // Verify PIN
      const isValid = await argon2.verify(hash, pin);
      
      if (isValid) {
        // Reset failed attempts on success
        await this.resetFailedAttempts(patientUPI);
        
        // Log successful authentication
        await auditLedger.logEvent(
          'AUTH_SUCCESS',
          patientUPI,
          deviceId,
          { method: 'O-Pin' },
          'Patient',
          patientUPI
        );
        
        return true;
        
      } else {
        // Increment failed attempts
        const failedAttempts = await this.incrementFailedAttempts(patientUPI);
        
        // Log failed authentication
        await auditLedger.logEvent(
          'AUTH_FAILURE',
          patientUPI,
          deviceId,
          { 
            method: 'O-Pin',
            failedAttempts,
            maxAttempts: this.MAX_FAILED_ATTEMPTS
          },
          'Patient',
          patientUPI
        );
        
        // Check if max attempts reached
        if (failedAttempts >= this.MAX_FAILED_ATTEMPTS) {
          await this.lockAccount(patientUPI);
          throw new Error(`Too many failed attempts. Account locked for 1 hour.`);
        }
        
        return false;
      }
      
    } catch (error) {
      console.error('Error verifying PIN:', error);
      throw error;
    }
  }

  /**
   * Create new MFA session after successful authentication
   * @param {string} patientUPI 
   * @param {string} deviceId 
   * @param {string} deviceType - 'whatsapp', 'web', 'mobile'
   * @returns {Promise<Object>} Session token and metadata
   */
  async createSession(patientUPI, deviceId, deviceType = 'whatsapp') {
    try {
      // Generate secure session token
      const sessionToken = crypto.randomBytes(32).toString('hex');
      const sessionId = crypto.randomUUID();
      
      // Calculate expiry
      const expiresAt = new Date(Date.now() + this.SESSION_DURATION);
      
      // Store session
      await pool.query(
        `INSERT INTO mfa_sessions (
          session_id,
          patient_upi,
          device_id,
          device_type,
          session_token,
          expires_at,
          created_at,
          last_activity
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
        [sessionId, patientUPI, deviceId, deviceType, sessionToken, expiresAt]
      );
      
      // Log session creation
      await auditLedger.logEvent(
        'SESSION_CREATED',
        patientUPI,
        deviceId,
        { 
          sessionId,
          deviceType,
          expiresAt: expiresAt.toISOString()
        },
        'Session',
        sessionId
      );
      
      return {
        sessionId,
        sessionToken,
        expiresAt: expiresAt.toISOString(),
        deviceType,
        duration: this.SESSION_DURATION
      };
      
    } catch (error) {
      console.error('Error creating session:', error);
      throw new Error('Failed to create authentication session');
    }
  }

  /**
   * Validate existing session
   * @param {string} sessionToken 
   * @returns {Promise<Object>} Session validation result
   */
  async validateSession(sessionToken) {
    try {
      const result = await pool.query(
        `SELECT 
          session_id,
          patient_upi,
          device_id,
          device_type,
          expires_at,
          last_activity
        FROM mfa_sessions 
        WHERE session_token = $1 
        AND expires_at > NOW()
        AND revoked = false`,
        [sessionToken]
      );
      
      if (result.rows.length === 0) {
        return {
          valid: false,
          reason: 'Session expired or invalid'
        };
      }
      
      const session = result.rows[0];
      
      // Update last activity
      await pool.query(
        'UPDATE mfa_sessions SET last_activity = NOW() WHERE session_id = $1',
        [session.session_id]
      );
      
      return {
        valid: true,
        sessionId: session.session_id,
        patientUPI: session.patient_upi,
        deviceId: session.device_id,
        deviceType: session.device_type,
        expiresAt: session.expires_at
      };
      
    } catch (error) {
      console.error('Error validating session:', error);
      return { valid: false, reason: 'Validation error' };
    }
  }

  /**
   * Revoke a session (logout)
   * @param {string} sessionToken 
   * @param {string} reason 
   */
  async revokeSession(sessionToken, reason = 'User logout') {
    try {
      const result = await pool.query(
        `UPDATE mfa_sessions 
        SET revoked = true, revoked_at = NOW(), revoke_reason = $2
        WHERE session_token = $1
        RETURNING patient_upi, device_id`,
        [sessionToken, reason]
      );
      
      if (result.rows.length > 0) {
        const { patient_upi, device_id } = result.rows[0];
        
        await auditLedger.logEvent(
          'SESSION_REVOKED',
          patient_upi,
          device_id,
          { reason },
          'Session',
          sessionToken
        );
      }
      
    } catch (error) {
      console.error('Error revoking session:', error);
    }
  }

  /**
   * Check if account is locked
   * @param {string} patientUPI 
   * @returns {Promise<Object>} Lock status
   */
  async isAccountLocked(patientUPI) {
    try {
      const result = await pool.query(
        `SELECT 
          failed_attempts,
          locked_until,
          NOW() as current_time
        FROM patient_security 
        WHERE patient_upi = $1`,
        [patientUPI]
      );
      
      if (result.rows.length === 0) {
        return { locked: false };
      }
      
      const { failed_attempts, locked_until, current_time } = result.rows[0];
      
      // Check if still locked
      if (locked_until && new Date(locked_until) > new Date(current_time)) {
        return {
          locked: true,
          unlockTime: locked_until,
          failedAttempts: failed_attempts
        };
      }
      
      return { locked: false, failedAttempts: failed_attempts };
      
    } catch (error) {
      console.error('Error checking lock status:', error);
      return { locked: false };
    }
  }

  /**
   * Increment failed authentication attempts
   * @param {string} patientUPI 
   * @returns {Promise<number>} New failed attempt count
   */
  async incrementFailedAttempts(patientUPI) {
    try {
      const result = await pool.query(
        `INSERT INTO patient_security (patient_upi, failed_attempts, last_failed_attempt)
        VALUES ($1, 1, NOW())
        ON CONFLICT (patient_upi) 
        DO UPDATE SET 
          failed_attempts = patient_security.failed_attempts + 1,
          last_failed_attempt = NOW()
        RETURNING failed_attempts`,
        [patientUPI]
      );
      
      return result.rows[0].failed_attempts;
      
    } catch (error) {
      console.error('Error incrementing failed attempts:', error);
      return 0;
    }
  }

  /**
   * Reset failed attempts after successful auth
   * @param {string} patientUPI 
   */
  async resetFailedAttempts(patientUPI) {
    try {
      await pool.query(
        `UPDATE patient_security 
        SET failed_attempts = 0, locked_until = NULL
        WHERE patient_upi = $1`,
        [patientUPI]
      );
      
    } catch (error) {
      console.error('Error resetting failed attempts:', error);
    }
  }

  /**
   * Lock account after max failed attempts
   * @param {string} patientUPI 
   */
  async lockAccount(patientUPI) {
    try {
      const lockoutTime = new Date(Date.now() + this.LOCKOUT_DURATION);
      
      await pool.query(
        `UPDATE patient_security 
        SET locked_until = $2
        WHERE patient_upi = $1`,
        [patientUPI, lockoutTime]
      );
      
      // Log lockout
      await auditLedger.logEvent(
        'ACCOUNT_LOCKED',
        patientUPI,
        'system',
        { 
          reason: 'Max failed attempts reached',
          lockoutDuration: this.LOCKOUT_DURATION,
          unlockTime: lockoutTime.toISOString()
        },
        'Patient',
        patientUPI
      );
      
    } catch (error) {
      console.error('Error locking account:', error);
    }
  }

  /**
   * Change O-Pin (requires current PIN verification)
   * @param {string} patientUPI 
   * @param {string} currentPin 
   * @param {string} newPin 
   * @param {string} deviceId 
   * @returns {Promise<boolean>} Success status
   */
  async changePin(patientUPI, currentPin, newPin, deviceId) {
    try {
      // Get current hash
      const result = await pool.query(
        'SELECT pin_hash FROM patients WHERE upi = $1',
        [patientUPI]
      );
      
      if (result.rows.length === 0) {
        throw new Error('Patient not found');
      }
      
      const currentHash = result.rows[0].pin_hash;
      
      // Verify current PIN
      const isValid = await this.verifyPin(currentPin, currentHash, patientUPI, deviceId);
      
      if (!isValid) {
        throw new Error('Current PIN is incorrect');
      }
      
      // Hash new PIN
      const newHash = await this.hashPin(newPin);
      
      // Update in database
      await pool.query(
        'UPDATE patients SET pin_hash = $1, pin_changed_at = NOW() WHERE upi = $2',
        [newHash, patientUPI]
      );
      
      // Log PIN change
      await auditLedger.logEvent(
        'PIN_CHANGED',
        patientUPI,
        deviceId,
        { method: 'User initiated' },
        'Patient',
        patientUPI
      );
      
      return true;
      
    } catch (error) {
      console.error('Error changing PIN:', error);
      throw error;
    }
  }

  /**
   * Emergency unlock (admin only)
   * @param {string} patientUPI 
   * @param {string} adminId 
   * @param {string} reason 
   */
  async emergencyUnlock(patientUPI, adminId, reason) {
    try {
      await pool.query(
        `UPDATE patient_security 
        SET failed_attempts = 0, locked_until = NULL
        WHERE patient_upi = $1`,
        [patientUPI]
      );
      
      // Log emergency unlock
      await auditLedger.logEvent(
        'EMERGENCY_UNLOCK',
        patientUPI,
        adminId,
        { reason },
        'Patient',
        patientUPI
      );
      
    } catch (error) {
      console.error('Error during emergency unlock:', error);
      throw error;
    }
  }
}

// Export singleton
const mfaService = new MFAService();

module.exports = { MFAService, mfaService };
