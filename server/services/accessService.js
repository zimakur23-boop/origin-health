/**
 * ORIGIN Access Service
 * Handles access control, shared access, and emergency tokens
 */

const db = require('../database/connection');
const { KeyManagementService } = require('./keyManagementService');
const { logger } = require('../utils/logger');

class AccessService {
  constructor() {
    this.keyService = new KeyManagementService();
  }

  /**
   * Create shared access link
   */
  async createSharedAccess(userId, accessData) {
    try {
      const {
        grantedToType,
        grantedToEmail,
        accessLevel,
        expiresInDays = 7,
        purpose,
        allowedTypes,
        excludedTypes
      } = accessData;

      // Generate access token
      const token = this.keyService.encryption.generateSecureToken(32);
      const tokenHash = this.hashToken(token);

      // Calculate expiry
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + expiresInDays);

      const result = await db.query(`
        INSERT INTO shared_access (
          user_id, granted_to_type, granted_to_email, access_level,
          allowed_record_types, excluded_record_types, expires_at,
          access_token_hash, purpose, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
        RETURNING id, access_token_hash, expires_at
      `, [
        userId,
        grantedToType,
        grantedToEmail,
        accessLevel,
        allowedTypes || null,
        excludedTypes || ['mental_health', 'sexual_health'],
        expiresAt,
        tokenHash,
        purpose,
        'active'
      ]);

      const access = result.rows[0];

      logger.info(`Shared access created: ${access.id} for user ${userId}`);

      return {
        id: access.id,
        token,
        accessUrl: `https://origin.health/access/${token}`,
        expiresAt: access.expires_at,
        accessLevel
      };

    } catch (error) {
      logger.error('Failed to create shared access:', error);
      throw error;
    }
  }

  /**
   * Verify access token
   */
  async verifyAccessToken(token) {
    try {
      const tokenHash = this.hashToken(token);

      const result = await db.query(`
        SELECT 
          id, user_id, granted_to_type, granted_to_email, access_level,
          allowed_record_types, excluded_record_types, expires_at,
          status, access_count
        FROM shared_access
        WHERE access_token_hash = $1
      `, [tokenHash]);

      if (result.rows.length === 0) {
        return { valid: false, reason: 'token_not_found' };
      }

      const access = result.rows[0];

      // Check status
      if (access.status !== 'active') {
        return { valid: false, reason: `access_${access.status}` };
      }

      // Check expiry
      if (new Date() > new Date(access.expires_at)) {
        // Auto-expire
        await db.query(`
          UPDATE shared_access SET status = 'expired' WHERE id = $1
        `, [access.id]);
        
        return { valid: false, reason: 'access_expired' };
      }

      return {
        valid: true,
        accessId: access.id,
        userId: access.user_id,
        accessLevel: access.access_level,
        allowedTypes: access.allowed_record_types,
        excludedTypes: access.excluded_record_types,
        grantedTo: access.granted_to_email
      };

    } catch (error) {
      logger.error('Token verification failed:', error);
      return { valid: false, reason: 'verification_error' };
    }
  }

  /**
   * Record access using token
   */
  async recordTokenAccess(token, viewerInfo) {
    try {
      const verification = await this.verifyAccessToken(token);
      if (!verification.valid) {
        return verification;
      }

      // Update access count
      await db.query(`
        UPDATE shared_access
        SET 
          access_count = access_count + 1,
          last_accessed_at = NOW()
        WHERE id = $1
      `, [verification.accessId]);

      // Log the access
      await this.logAccess({
        viewerType: 'shared_user',
        targetUserId: verification.userId,
        action: 'view_shared',
        accessMethod: 'shared_link',
        ip: viewerInfo.ip,
        userAgent: viewerInfo.userAgent
      });

      return verification;

    } catch (error) {
      logger.error('Record token access failed:', error);
      throw error;
    }
  }

  /**
   * Revoke shared access
   */
  async revokeSharedAccess(accessId, userId) {
    try {
      const result = await db.query(`
        UPDATE shared_access
        SET status = 'revoked', revoked_at = NOW(), revoked_by = $1
        WHERE id = $2 AND user_id = $1
        RETURNING id
      `, [userId, accessId]);

      if (result.rows.length === 0) {
        throw new Error('Access not found or unauthorized');
      }

      logger.info(`Shared access revoked: ${accessId}`);

      return { success: true };

    } catch (error) {
      logger.error('Revoke shared access failed:', error);
      throw error;
    }
  }

  /**
   * Generate emergency access token
   */
  async generateEmergencyToken(userId, hospitalId, durationMinutes = 30) {
    try {
      const token = this.keyService.encryption.generateSecureToken(32);
      const tokenHash = this.hashToken(token);

      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes);

      const result = await db.query(`
        INSERT INTO shared_access (
          user_id, granted_to_type, granted_to_id, access_level,
          expires_at, access_token_hash, status, purpose, created_via, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        RETURNING id, expires_at
      `, [
        userId,
        'hospital',
        hospitalId,
        'emergency_only',
        expiresAt,
        tokenHash,
        'active',
        'Emergency access',
        'emergency_card'
      ]);

      const access = result.rows[0];

      logger.info(`Emergency token created: ${access.id} for ${userId}`);

      return {
        id: access.id,
        token,
        expiresAt: access.expires_at,
        durationMinutes
      };

    } catch (error) {
      logger.error('Generate emergency token failed:', error);
      throw error;
    }
  }

  /**
   * Verify emergency token
   */
  async verifyEmergencyToken(token) {
    try {
      const verification = await this.verifyAccessToken(token);
      
      if (!verification.valid) {
        return false;
      }

      return verification.accessLevel === 'emergency_only';

    } catch (error) {
      logger.error('Verify emergency token failed:', error);
      return false;
    }
  }

  /**
   * Check if user has access to another user's records
   */
  async checkAccess(viewerId, targetId, action = 'view') {
    try {
      // Same user
      if (viewerId === targetId) {
        return { allowed: true, type: 'self' };
      }

      // Family link
      const familyResult = await db.query(`
        SELECT permissions FROM family_links
        WHERE owner_user_id = $1
        AND member_user_id = $2
        AND status = 'active'
      `, [targetId, viewerId]);

      if (familyResult.rows.length > 0) {
        const perms = familyResult.rows[0].permissions;
        if (perms[action]) {
          return { allowed: true, type: 'family', permissions: perms };
        }
      }

      // Shared access
      const sharedResult = await db.query(`
        SELECT access_level FROM shared_access
        WHERE user_id = $1
        AND (granted_to_id = $2)
        AND status = 'active'
        AND expires_at > NOW()
      `, [targetId, viewerId]);

      if (sharedResult.rows.length > 0) {
        return { 
          allowed: true, 
          type: 'shared', 
          accessLevel: sharedResult.rows[0].access_level 
        };
      }

      return { allowed: false, reason: 'no_access' };

    } catch (error) {
      logger.error('Access check failed:', error);
      return { allowed: false, reason: 'error' };
    }
  }

  /**
   * Log access
   */
  async logAccess(logData) {
    try {
      const {
        viewerUserId,
        viewerType,
        targetUserId,
        targetRecordId,
        action,
        accessMethod,
        delegationId,
        ip,
        userAgent,
        deviceId,
        accessedDataSummary
      } = logData;

      // Get previous log hash for chain
      const prevResult = await db.query(`
        SELECT integrity_hash FROM access_logs
        WHERE target_user_id = $1
        ORDER BY created_at DESC
        LIMIT 1
      `, [targetUserId]);

      const previousHash = prevResult.rows.length > 0 
        ? prevResult.rows[0].integrity_hash 
        : '0000000000000000000000000000000000000000000000000000000000000000';

      // Compute integrity hash
      const integrityData = {
        viewerUserId,
        targetUserId,
        action,
        timestamp: new Date().toISOString(),
        previousHash
      };

      const integrityHash = this.keyService.encryption.computeHash(
        JSON.stringify(integrityData)
      );

      await db.query(`
        INSERT INTO access_logs (
          viewer_user_id, viewer_type, target_user_id, target_record_id,
          action, access_method, delegation_id, ip_address, user_agent,
          device_id, previous_log_hash, integrity_hash, accessed_data_summary, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
      `, [
        viewerUserId,
        viewerType || 'user',
        targetUserId,
        targetRecordId,
        action,
        accessMethod,
        delegationId,
        ip,
        userAgent,
        deviceId,
        previousHash,
        integrityHash,
        accessedDataSummary ? JSON.stringify(accessedDataSummary) : null
      ]);

    } catch (error) {
      logger.error('Access logging failed:', error);
    }
  }

  /**
   * Get access logs
   */
  async getAccessLogs(userId, options = {}) {
    try {
      const { limit = 100, offset = 0, action } = options;

      let query = `
        SELECT 
          al.id, al.viewer_type, al.action, al.access_method,
          al.ip_address, al.device_id, al.created_at,
          al.accessed_data_summary,
          u.origin_id as viewer_origin_id,
          u.first_name as viewer_first_name,
          u.last_name as viewer_last_name
        FROM access_logs al
        LEFT JOIN users u ON al.viewer_user_id = u.id
        WHERE al.target_user_id = $1
      `;

      const params = [userId];

      if (action) {
        params.push(action);
        query += ` AND al.action = $${params.length}`;
      }

      query += ` ORDER BY al.created_at DESC`;
      
      params.push(limit);
      query += ` LIMIT $${params.length}`;
      
      params.push(offset);
      query += ` OFFSET $${params.length}`;

      const result = await db.query(query, params);

      return result.rows.map(row => ({
        id: row.id,
        viewer: row.viewer_origin_id ? {
          originId: row.viewer_origin_id,
          name: `${row.viewer_first_name} ${row.viewer_last_name}`,
          type: row.viewer_type
        } : { type: row.viewer_type },
        action: row.action,
        accessMethod: row.access_method,
        ip: row.ip_address,
        device: row.device_id,
        dataSummary: row.accessed_data_summary,
        timestamp: row.created_at
      }));

    } catch (error) {
      logger.error('Get access logs failed:', error);
      throw error;
    }
  }

  /**
   * Verify access log integrity
   */
  async verifyAccessLogIntegrity(userId) {
    try {
      const logs = await db.query(`
        SELECT id, integrity_hash, previous_log_hash, created_at
        FROM access_logs
        WHERE target_user_id = $1
        ORDER BY created_at ASC
      `, [userId]);

      const issues = [];

      // Verify chain
      for (let i = 1; i < logs.rows.length; i++) {
        const current = logs.rows[i];
        const previous = logs.rows[i - 1];

        if (current.previous_log_hash !== previous.integrity_hash) {
          issues.push({
            type: 'chain_break',
            logId: current.id,
            expected: previous.integrity_hash,
            actual: current.previous_log_hash
          });
        }
      }

      return {
        userId,
        isValid: issues.length === 0,
        totalLogs: logs.rows.length,
        issues,
        verifiedAt: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Verify log integrity failed:', error);
      throw error;
    }
  }

  // Utility
  hashToken(token) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

module.exports = {
  AccessService
};
