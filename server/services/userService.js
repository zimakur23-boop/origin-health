/**
 * ORIGIN User Service
 * Handles user identity, authentication, and profile management
 */

const db = require('../database/connection');
const { KeyManagementService } = require('./keyManagementService');
const { logger } = require('../utils/logger');

class UserService {
  constructor() {
    this.keyService = new KeyManagementService();
  }

  /**
   * Create new ORIGIN identity
   */
  async createIdentity(userData) {
    try {
      // Generate cryptographic keys
      const { publicKey, encryptedPrivateKey, keyVersion } = 
        await this.keyService.generateUserKeyPair(userData.devicePasscode);

      // Generate origin ID
      const originId = this.generateOriginId(userData.country || 'KE');

      // Generate recovery phrase
      const { phrase: recoveryPhrase, hash: recoveryHash } = 
        await this.keyService.generateRecoveryPhrase();

      // Insert user into database
      const result = await db.query(`
        INSERT INTO users (
          origin_id, email, phone, public_key, encrypted_private_key,
          key_version, first_name, last_name, date_of_birth, blood_group,
          gender, nationality, recovery_phrase_hash, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
        RETURNING id, origin_id, created_at
      `, [
        originId,
        userData.email,
        userData.phone,
        publicKey,
        encryptedPrivateKey,
        keyVersion,
        userData.firstName,
        userData.lastName,
        userData.dateOfBirth,
        userData.bloodGroup,
        userData.gender,
        userData.nationality || userData.country,
        recoveryHash,
        'active'
      ]);

      const user = result.rows[0];

      // Create initial subscription (individual tier)
      await db.query(`
        INSERT INTO subscriptions (user_id, tier, status, created_at)
        VALUES ($1, 'individual', 'active', NOW())
      `, [user.id]);

      logger.info(`User created: ${originId} (${user.id})`);

      return {
        id: user.id,
        originId: user.origin_id,
        publicKey,
        privateKey: encryptedPrivateKey, // Encrypted, needs device passcode
        recoveryPhrase,
        createdAt: user.created_at
      };

    } catch (error) {
      logger.error('Failed to create user:', error);
      throw new Error('User creation failed');
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    try {
      const result = await db.query(`
        SELECT 
          id, origin_id, email, phone, public_key, first_name, last_name,
          date_of_birth, blood_group, gender, nationality, status,
          created_at, last_login, two_factor_enabled
        FROM users
        WHERE id = $1
      `, [userId]);

      if (result.rows.length === 0) {
        return null;
      }

      return this.formatUser(result.rows[0]);
    } catch (error) {
      logger.error('Failed to get user:', error);
      throw error;
    }
  }

  /**
   * Get user by origin ID
   */
  async getUserByOriginId(originId) {
    try {
      const result = await db.query(`
        SELECT 
          id, origin_id, email, phone, public_key, first_name, last_name,
          date_of_birth, blood_group, gender, nationality, status,
          created_at, last_login
        FROM users
        WHERE origin_id = $1
      `, [originId]);

      if (result.rows.length === 0) {
        return null;
      }

      return this.formatUser(result.rows[0]);
    } catch (error) {
      logger.error('Failed to get user by origin ID:', error);
      throw error;
    }
  }

  /**
   * Get user by phone (for login)
   */
  async getUserByPhone(phone) {
    try {
      const result = await db.query(`
        SELECT 
          id, origin_id, email, phone, public_key, encrypted_private_key,
          first_name, last_name, status, two_factor_enabled
        FROM users
        WHERE phone = $1
      `, [phone]);

      if (result.rows.length === 0) {
        return null;
      }

      return this.formatUser(result.rows[0]);
    } catch (error) {
      logger.error('Failed to get user by phone:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId, updates) {
    try {
      const allowedFields = ['first_name', 'last_name', 'email', 'blood_group', 'gender'];
      const fields = [];
      const values = [];
      let paramCount = 1;

      for (const [key, value] of Object.entries(updates)) {
        if (allowedFields.includes(key) && value !== undefined) {
          fields.push(`${key} = $${paramCount}`);
          values.push(value);
          paramCount++;
        }
      }

      if (fields.length === 0) {
        return await this.getUserById(userId);
      }

      values.push(userId);

      const result = await db.query(`
        UPDATE users
        SET ${fields.join(', ')}, updated_at = NOW()
        WHERE id = $${paramCount}
        RETURNING *
      `, values);

      logger.info(`Profile updated: ${userId}`);

      return this.formatUser(result.rows[0]);
    } catch (error) {
      logger.error('Failed to update profile:', error);
      throw error;
    }
  }

  /**
   * Get user's family members
   */
  async getFamilyMembers(userId) {
    try {
      // Get members this user has granted access to
      const result = await db.query(`
        SELECT 
          fl.id, fl.relationship, fl.permissions, fl.status, fl.expires_at,
          fl.created_at, fl.revoked_at,
          u.id as member_id, u.origin_id as member_origin_id,
          u.first_name, u.last_name, u.date_of_birth
        FROM family_links fl
        JOIN users u ON fl.member_user_id = u.id
        WHERE fl.owner_user_id = $1
        ORDER BY fl.created_at DESC
      `, [userId]);

      return result.rows.map(row => ({
        id: row.id,
        relationship: row.relationship,
        permissions: row.permissions,
        status: row.status,
        expiresAt: row.expires_at,
        member: {
          id: row.member_id,
          originId: row.member_origin_id,
          firstName: row.first_name,
          lastName: row.last_name,
          dateOfBirth: row.date_of_birth
        }
      }));
    } catch (error) {
      logger.error('Failed to get family members:', error);
      throw error;
    }
  }

  /**
   * Get families this user is a member of
   */
  async getFamilyMemberships(userId) {
    try {
      const result = await db.query(`
        SELECT 
          fl.id, fl.relationship, fl.permissions, fl.status, fl.expires_at,
          u.id as owner_id, u.origin_id as owner_origin_id,
          u.first_name, u.last_name
        FROM family_links fl
        JOIN users u ON fl.owner_user_id = u.id
        WHERE fl.member_user_id = $1
        AND fl.status = 'active'
        ORDER BY fl.created_at DESC
      `, [userId]);

      return result.rows.map(row => ({
        id: row.id,
        relationship: row.relationship,
        permissions: row.permissions,
        status: row.status,
        expiresAt: row.expires_at,
        owner: {
          id: row.owner_id,
          originId: row.owner_origin_id,
          firstName: row.first_name,
          lastName: row.last_name
        }
      }));
    } catch (error) {
      logger.error('Failed to get family memberships:', error);
      throw error;
    }
  }

  /**
   * Add family member
   */
  async addFamilyMember(ownerId, memberData) {
    try {
      // Get member user by origin ID or phone
      let memberUser;
      
      if (memberData.originId) {
        memberUser = await this.getUserByOriginId(memberData.originId);
      } else if (memberData.phone) {
        memberUser = await this.getUserByPhone(memberData.phone);
      }

      if (!memberUser) {
        throw new Error('Family member not found');
      }

      // Check for existing relationship
      const existing = await db.query(`
        SELECT id FROM family_links
        WHERE owner_user_id = $1 AND member_user_id = $2 AND relationship = $3
      `, [ownerId, memberUser.id, memberData.relationship]);

      if (existing.rows.length > 0) {
        throw new Error('Relationship already exists');
      }

      // Create delegation
      const owner = await this.getUserById(ownerId);
      
      // Create family link
      const result = await db.query(`
        INSERT INTO family_links (
          owner_user_id, member_user_id, relationship, permissions,
          status, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING *
      `, [
        ownerId,
        memberUser.id,
        memberData.relationship,
        JSON.stringify(memberData.permissions || {
          view: true,
          edit: false,
          share: false,
          emergency: true,
          export: false,
          delete: false
        }),
        'active'
      ]);

      logger.info(`Family member added: ${ownerId} → ${memberUser.id}`);

      return {
        id: result.rows[0].id,
        member: memberUser,
        relationship: memberData.relationship,
        permissions: result.rows[0].permissions
      };
    } catch (error) {
      logger.error('Failed to add family member:', error);
      throw error;
    }
  }

  /**
   * Revoke family access
   */
  async revokeFamilyAccess(linkId, revokerId) {
    try {
      const result = await db.query(`
        UPDATE family_links
        SET status = 'revoked', revoked_at = NOW(), revoked_by = $1
        WHERE id = $2 AND owner_user_id = $1
        RETURNING *
      `, [revokerId, linkId]);

      if (result.rows.length === 0) {
        throw new Error('Family link not found or unauthorized');
      }

      logger.info(`Family access revoked: ${linkId} by ${revokerId}`);

      return result.rows[0];
    } catch (error) {
      logger.error('Failed to revoke family access:', error);
      throw error;
    }
  }

  /**
   * Get user's public key
   */
  async getPublicKey(userId) {
    try {
      const result = await db.query(`
        SELECT public_key FROM users WHERE id = $1
      `, [userId]);

      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0].public_key;
    } catch (error) {
      logger.error('Failed to get public key:', error);
      throw error;
    }
  }

  /**
   * Update last login
   */
  async updateLastLogin(userId) {
    try {
      await db.query(`
        UPDATE users SET last_login = NOW() WHERE id = $1
      `, [userId]);
    } catch (error) {
      logger.error('Failed to update last login:', error);
    }
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  generateOriginId(countryCode = 'KE') {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    return `ORG-${countryCode}-${year}-${random}`;
  }

  formatUser(row) {
    return {
      id: row.id,
      originId: row.origin_id,
      email: row.email,
      phone: row.phone,
      publicKey: row.public_key,
      encryptedPrivateKey: row.encrypted_private_key,
      firstName: row.first_name,
      lastName: row.last_name,
      dateOfBirth: row.date_of_birth,
      bloodGroup: row.blood_group,
      gender: row.gender,
      nationality: row.nationality,
      status: row.status,
      twoFactorEnabled: row.two_factor_enabled,
      lastLogin: row.last_login,
      createdAt: row.created_at
    };
  }
}

module.exports = {
  UserService
};
