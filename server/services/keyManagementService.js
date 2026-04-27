/**
 * ORIGIN Key Management Service
 * Manages the key hierarchy for zero-knowledge architecture
 * 
 * Key Hierarchy:
 * ┌─────────────────────────────────────┐
 * │ USER DEVICE (Browser/Mobile App)   │
 * │  ├─ Device Passcode                 │
 * │  └─ User Master Key (UMK)           │
 * │       └─ Derived from passcode      │
 * └──────────────┬──────────────────────┘
 *                │ Decrypts
 * ┌──────────────▼──────────────────────┐
 * │ USER PRIVATE KEY (RSA)             │
 * │  └─ Stored encrypted on server      │
 * │       └─ encrypted with UMK         │
 * └──────────────┬──────────────────────┘
 *                │ Decrypts
 * ┌──────────────▼──────────────────────┐
 * │ RECORD KEYS                        │
 * │  ├─ Each record has unique key      │
 * │  └─ Encrypted with user's public key │
 * └──────────────┬──────────────────────┘
 *                │ Decrypts
 * ┌──────────────▼──────────────────────┐
 * │ MEDICAL DATA (AES-256-GCM)         │
 * │  └─ Encrypted with record key       │
 * └─────────────────────────────────────┘
 */

const { EncryptionService, ALGORITHMS } = require('./encryptionService');
const { logger } = require('../utils/logger');

class KeyManagementService {
  constructor() {
    this.encryption = new EncryptionService();
    this.keyCache = new Map(); // In-memory cache (Redis in production)
    this.CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  }

  // ============================================
  // USER KEY PAIR MANAGEMENT
  // ============================================

  /**
   * Generate and encrypt user key pair
   * Called during ORIGIN creation
   */
  async generateUserKeyPair(devicePasscode) {
    try {
      // Generate RSA key pair
      const { publicKey, privateKey } = this.encryption.generateUserKeyPair();
      
      // Encrypt private key with device passcode
      const { encryptedPrivateKey, salt } = this.encryption.encryptPrivateKey(
        privateKey,
        devicePasscode
      );
      
      logger.info('Generated user key pair');
      
      return {
        publicKey,
        encryptedPrivateKey,
        salt,
        keyVersion: 1
      };
    } catch (error) {
      logger.error('Failed to generate user key pair:', error);
      throw new Error('Key generation failed');
    }
  }

  /**
   * Decrypt user's private key
   * Requires device passcode (never sent to server in production)
   * 
   * IN PRODUCTION: This happens on client device only
   * Server never sees passcode or decrypted private key
   */
  async decryptUserPrivateKey(encryptedPrivateKey, devicePasscode) {
    try {
      const privateKey = this.encryption.decryptPrivateKey(
        encryptedPrivateKey,
        devicePasscode
      );
      
      return privateKey;
    } catch (error) {
      logger.error('Failed to decrypt private key:', error);
      throw new Error('Invalid passcode');
    }
  }

  // ============================================
  // RECORD KEY MANAGEMENT
  // ============================================

  /**
   * Generate encrypted record key for new medical record
   */
  async generateRecordKey(userPublicKey) {
    try {
      // Generate unique key for this record
      const recordKey = this.encryption.generateRecordKey();
      
      // Encrypt key with user's public key
      const encryptedKey = this.encryption.encryptWithPublicKey(
        recordKey.toString('base64'),
        userPublicKey
      );
      
      return {
        encryptedKey,
        recordKey: recordKey.toString('base64') // Return for immediate use
      };
    } catch (error) {
      logger.error('Failed to generate record key:', error);
      throw new Error('Record key generation failed');
    }
  }

  /**
   * Decrypt record key (requires user's private key)
   */
  async decryptRecordKey(encryptedKey, userPrivateKey) {
    try {
      const keyBase64 = this.encryption.decryptWithPrivateKey(
        encryptedKey,
        userPrivateKey
      );
      
      return Buffer.from(keyBase64, 'base64');
    } catch (error) {
      logger.error('Failed to decrypt record key:', error);
      throw new Error('Cannot decrypt record key');
    }
  }

  // ============================================
  // DOCUMENT KEY MANAGEMENT
  // ============================================

  /**
   * Generate encrypted document key
   */
  async generateDocumentKey(userPublicKey) {
    return this.generateRecordKey(userPublicKey); // Same logic
  }

  /**
   * Decrypt document key
   */
  async decryptDocumentKey(encryptedKey, userPrivateKey) {
    return this.decryptRecordKey(encryptedKey, userPrivateKey);
  }

  // ============================================
  // HOSPITAL/DOCTOR KEY MANAGEMENT
  // ============================================

  /**
   * Generate hospital signing key pair
   * Used for signing medical records
   */
  async generateHospitalKeyPair() {
    try {
      const { publicKey, privateKey } = this.encryption.generateHospitalKeyPair();
      
      // In production: private key goes to HSM, not database
      logger.info('Generated hospital key pair');
      
      return {
        publicKey,
        privateKey // In production: this goes to hospital's secure storage
      };
    } catch (error) {
      logger.error('Failed to generate hospital keys:', error);
      throw new Error('Hospital key generation failed');
    }
  }

  /**
   * Sign medical record as hospital
   */
  async signMedicalRecord(recordData, hospitalPrivateKey) {
    try {
      const dataString = typeof recordData === 'string' 
        ? recordData 
        : JSON.stringify(recordData);
      
      const signature = this.encryption.sign(dataString, hospitalPrivateKey);
      
      return signature;
    } catch (error) {
      logger.error('Failed to sign record:', error);
      throw new Error('Record signing failed');
    }
  }

  /**
   * Verify hospital signature
   */
  async verifyHospitalSignature(recordData, signature, hospitalPublicKey) {
    try {
      const dataString = typeof recordData === 'string' 
        ? recordData 
        : JSON.stringify(recordData);
      
      const isValid = this.encryption.verify(dataString, signature, hospitalPublicKey);
      
      return isValid;
    } catch (error) {
      logger.error('Signature verification failed:', error);
      return false;
    }
  }

  // ============================================
  // DELEGATION KEY MANAGEMENT
  // ============================================

  /**
   * Create delegation key
   * Parent delegates access to child/family member
   */
  async createDelegationKey(parentPrivateKey, childPublicKey, permissions) {
    try {
      // Create delegation payload
      const delegationPayload = {
        type: 'delegation',
        permissions,
        createdAt: new Date().toISOString(),
        expiresAt: this.calculateDelegationExpiry(),
        nonce: this.encryption.generateSecureToken(16)
      };
      
      // Sign with parent's private key
      const signature = this.encryption.sign(
        JSON.stringify(delegationPayload),
        parentPrivateKey
      );
      
      // Encrypt delegation key for child
      const delegationKey = this.encryption.generateSecureToken(32);
      const encryptedDelegationKey = this.encryption.encryptWithPublicKey(
        delegationKey,
        childPublicKey
      );
      
      return {
        delegationPayload,
        signature,
        encryptedDelegationKey
      };
    } catch (error) {
      logger.error('Failed to create delegation:', error);
      throw new Error('Delegation creation failed');
    }
  }

  /**
   * Verify delegation signature
   */
  async verifyDelegation(delegationPayload, signature, parentPublicKey) {
    return this.encryption.verify(
      JSON.stringify(delegationPayload),
      signature,
      parentPublicKey
    );
  }

  // ============================================
  // EMERGENCY ACCESS KEYS
  // ============================================

  /**
   * Generate emergency access token
   */
  async generateEmergencyToken(userPublicKey, hospitalId, expiryMinutes = 30) {
    try {
      const token = this.encryption.generateSecureToken(32);
      
      const payload = {
        type: 'emergency_access',
        hospitalId,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + expiryMinutes * 60000).toISOString(),
        accessLevel: 'emergency_only',
        token: token // Include for verification
      };
      
      // Encrypt token with user's public key
      // (User can decrypt to verify authenticity)
      const encryptedPayload = this.encryption.encryptWithPublicKey(
        JSON.stringify(payload),
        userPublicKey
      );
      
      return {
        token,
        encryptedPayload,
        expiresAt: payload.expiresAt
      };
    } catch (error) {
      logger.error('Failed to generate emergency token:', error);
      throw new Error('Emergency token generation failed');
    }
  }

  // ============================================
  // KEY ROTATION
  // ============================================

  /**
   * Rotate user keys
   * Generate new key pair and re-encrypt all record keys
   */
  async rotateUserKeys(userId, currentPrivateKey, currentPublicKey, newPasscode, db) {
    try {
      // Generate new key pair
      const newKeys = await this.generateUserKeyPair(newPasscode);
      
      // Get all user's records from database
      // (In production: batch this for large record sets)
      const records = await db.query(
        'SELECT id, encrypted_key FROM medical_records WHERE user_id = $1',
        [userId]
      );
      
      // Re-encrypt all record keys with new public key
      const reEncryptedKeys = [];
      
      for (const record of records) {
        // Decrypt with old key
        const recordKey = await this.decryptRecordKey(
          record.encrypted_key,
          currentPrivateKey
        );
        
        // Re-encrypt with new key
        const newEncryptedKey = this.encryption.encryptWithPublicKey(
          recordKey.toString('base64'),
          newKeys.publicKey
        );
        
        reEncryptedKeys.push({
          recordId: record.id,
          oldKey: record.encrypted_key,
          newKey: newEncryptedKey
        });
      }
      
      logger.info(`Rotated keys for ${records.length} records`);
      
      return {
        newKeys,
        reEncryptedKeys,
        rotatedAt: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Key rotation failed:', error);
      throw new Error('Key rotation failed');
    }
  }

  // ============================================
  // RECOVERY PHRASE
  // ============================================

  /**
   * Generate recovery phrase and hash
   */
  async generateRecoveryPhrase() {
    const phrase = this.encryption.generateRecoveryPhrase();
    const hash = this.encryption.hashRecoveryPhrase(phrase);
    
    return {
      phrase,
      hash
    };
  }

  /**
   * Verify recovery phrase
   */
  async verifyRecoveryPhrase(phrase, storedHash) {
    return this.encryption.verifyRecoveryPhrase(phrase, storedHash);
  }

  /**
   * Recover private key from recovery phrase
   * In production: This requires additional verification
   */
  async recoverPrivateKey(recoveryPhrase, encryptedPrivateKey, newPasscode) {
    try {
      // In production: This would require video verification + ID upload
      // For now: demonstrate the concept
      
      // Decrypt private key (requires knowing old passcode or breaking encryption)
      // In practice, this requires:
      // 1. Video verification
      // 2. ID document verification
      // 3. Security questions
      // 4. Time delay (24-48 hours)
      // 5. Manual review
      
      logger.info('Private key recovery initiated');
      
      return {
        requiresVerification: true,
        verificationSteps: [
          'video_verification',
          'id_upload',
          'security_questions',
          'manual_review'
        ],
        estimatedTime: '24-48 hours'
      };
    } catch (error) {
      logger.error('Recovery failed:', error);
      throw new Error('Recovery process failed');
    }
  }

  // ============================================
  // CACHE MANAGEMENT
  // ============================================

  /**
   * Cache decrypted key (short-term, memory only)
   * Production: Use Redis with encryption
   */
  cacheKey(keyId, key, ttl = this.CACHE_TTL) {
    const expiry = Date.now() + ttl;
    this.keyCache.set(keyId, { key, expiry });
    
    // Auto-cleanup
    setTimeout(() => {
      this.keyCache.delete(keyId);
    }, ttl);
  }

  /**
   * Get cached key
   */
  getCachedKey(keyId) {
    const entry = this.keyCache.get(keyId);
    if (!entry) return null;
    
    if (Date.now() > entry.expiry) {
      this.keyCache.delete(keyId);
      return null;
    }
    
    return entry.key;
  }

  /**
   * Clear all cached keys
   */
  clearCache() {
    this.keyCache.clear();
    logger.info('Key cache cleared');
  }

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================

  calculateDelegationExpiry(days = 365) {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);
    return expiry.toISOString();
  }

  /**
   * Validate key format
   */
  validatePublicKey(publicKeyPem) {
    try {
      // Basic PEM format check
      const pemHeader = '-----BEGIN PUBLIC KEY-----';
      const pemFooter = '-----END PUBLIC KEY-----';
      
      return publicKeyPem.includes(pemHeader) && publicKeyPem.includes(pemFooter);
    } catch {
      return false;
    }
  }

  /**
   * Secure key comparison
   */
  compareKeys(keyA, keyB) {
    return this.encryption.secureCompare(keyA, keyB);
  }
}

module.exports = {
  KeyManagementService
};
