/**
 * ORIGIN Encryption Service
 * Zero-knowledge architecture: server never sees plaintext health data
 * 
 * Key Hierarchy:
 * 1. User Master Key (UMK) - 256-bit AES key, generated on device
 * 2. Record Key - unique per record, encrypted with user's public key
 * 3. Data - encrypted with Record Key
 * 4. User Private Key - encrypted with device passcode (server stores encrypted)
 */

const crypto = require('crypto');
const { logger } = require('../utils/logger');

// Encryption constants
const ALGORITHMS = {
  SYMMETRIC: 'aes-256-gcm',      // For data encryption
  ASYMMETRIC: 'rsa',              // For key encryption (hybrid)
  KEY_DERIVATION: 'pbkdf2',       // For deriving keys from passcodes
  HASH: 'sha256'                  // For integrity
};

const KEY_SIZES = {
  AES_KEY: 32,        // 256 bits
  IV: 16,             // 128 bits
  AUTH_TAG: 16,       // GCM auth tag
  RSA_KEY: 2048,      // RSA key size
  SALT: 32            // Salt for PBKDF2
};

/**
 * Encryption Service - Handles all cryptographic operations
 */
class EncryptionService {
  constructor() {
    // In production, integrate with KMS (AWS KMS, Azure Key Vault, etc.)
    this.kmsEnabled = process.env.KMS_ENABLED === 'true';
  }

  // ============================================
  // KEY GENERATION
  // ============================================

  /**
   * Generate User Master Key (UMK)
   * 256-bit random key for encrypting user's data
   * This key itself is encrypted with user's public key before storage
   */
  generateUserMasterKey() {
    return crypto.randomBytes(KEY_SIZES.AES_KEY);
  }

  /**
   * Generate Record Encryption Key
   * Unique key for each medical record
   */
  generateRecordKey() {
    return crypto.randomBytes(KEY_SIZES.AES_KEY);
  }

  /**
   * Generate RSA Key Pair for user
   * Public key: stored on server
   * Private key: encrypted with device passcode, stored on server
   */
  generateUserKeyPair() {
    return crypto.generateKeyPairSync('rsa', {
      modulusLength: KEY_SIZES.RSA_KEY,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });
  }

  /**
   * Generate RSA Key Pair for hospital/doctor
   * Used for signing medical records
   */
  generateHospitalKeyPair() {
    return crypto.generateKeyPairSync('rsa', {
      modulusLength: KEY_SIZES.RSA_KEY,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });
  }

  /**
   * Generate salt for key derivation
   */
  generateSalt() {
    return crypto.randomBytes(KEY_SIZES.SALT);
  }

  /**
   * Generate Initialization Vector (IV)
   */
  generateIV() {
    return crypto.randomBytes(KEY_SIZES.IV);
  }

  // ============================================
  // SYMMETRIC ENCRYPTION (AES-256-GCM)
  // ============================================

  /**
   * Encrypt data with AES-256-GCM
   * Returns: encryptedData + authTag + iv
   */
  encrypt(data, key) {
    try {
      const iv = this.generateIV();
      const cipher = crypto.createCipheriv(ALGORITHMS.SYMMETRIC, key, iv);
      
      let encrypted = cipher.update(data, 'utf8', 'base64');
      encrypted += cipher.final('base64');
      
      const authTag = cipher.getAuthTag();
      
      // Format: iv:authTag:encryptedData
      return {
        encrypted: `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`,
        algorithm: ALGORITHMS.SYMMETRIC,
        iv: iv.toString('base64')
      };
    } catch (error) {
      logger.error('Encryption failed:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt data with AES-256-GCM
   */
  decrypt(encryptedPayload, key) {
    try {
      const parts = encryptedPayload.split(':');
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted payload format');
      }
      
      const iv = Buffer.from(parts[0], 'base64');
      const authTag = Buffer.from(parts[1], 'base64');
      const encrypted = parts[2];
      
      const decipher = crypto.createDecipheriv(ALGORITHMS.SYMMETRIC, key, iv);
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(encrypted, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      logger.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data - invalid key or corrupted data');
    }
  }

  // ============================================
  // ASYMMETRIC ENCRYPTION (RSA)
  // ============================================

  /**
   * Encrypt with RSA public key
   * Used for encrypting record keys
   */
  encryptWithPublicKey(data, publicKeyPem) {
    try {
      const encrypted = crypto.publicEncrypt(
        {
          key: publicKeyPem,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: ALGORITHMS.HASH
        },
        Buffer.from(data, 'utf8')
      );
      
      return encrypted.toString('base64');
    } catch (error) {
      logger.error('Public key encryption failed:', error);
      throw new Error('Failed to encrypt with public key');
    }
  }

  /**
   * Decrypt with RSA private key
   */
  decryptWithPrivateKey(encryptedData, privateKeyPem) {
    try {
      const decrypted = crypto.privateDecrypt(
        {
          key: privateKeyPem,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: ALGORITHMS.HASH
        },
        Buffer.from(encryptedData, 'base64')
      );
      
      return decrypted.toString('utf8');
    } catch (error) {
      logger.error('Private key decryption failed:', error);
      throw new Error('Failed to decrypt with private key');
    }
  }

  // ============================================
  // DIGITAL SIGNATURES
  // ============================================

  /**
   * Sign data with RSA private key
   * Hospitals/doctors use this to sign medical records
   */
  sign(data, privateKeyPem) {
    try {
      const signature = crypto.sign(
        ALGORITHMS.HASH,
        Buffer.from(data),
        {
          key: privateKeyPem,
          padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
          saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST
        }
      );
      
      return signature.toString('base64');
    } catch (error) {
      logger.error('Signing failed:', error);
      throw new Error('Failed to sign data');
    }
  }

  /**
   * Verify signature with RSA public key
   */
  verify(data, signature, publicKeyPem) {
    try {
      const isValid = crypto.verify(
        ALGORITHMS.HASH,
        Buffer.from(data),
        {
          key: publicKeyPem,
          padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
          saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST
        },
        Buffer.from(signature, 'base64')
      );
      
      return isValid;
    } catch (error) {
      logger.error('Signature verification failed:', error);
      return false;
    }
  }

  // ============================================
  // KEY DERIVATION (PBKDF2)
  // ============================================

  /**
   * Derive encryption key from passcode
   * Used to encrypt user's private key
   */
  deriveKeyFromPasscode(passcode, salt, iterations = 100000) {
    try {
      const key = crypto.pbkdf2Sync(
        passcode,
        salt,
        iterations,
        KEY_SIZES.AES_KEY,
        ALGORITHMS.HASH
      );
      
      return key;
    } catch (error) {
      logger.error('Key derivation failed:', error);
      throw new Error('Failed to derive key from passcode');
    }
  }

  // ============================================
  // HIGH-LEVEL ENCRYPTION OPERATIONS
  // ============================================

  /**
   * Encrypt user's private key with their device passcode
   * This is what gets stored in encrypted_private_key column
   */
  encryptPrivateKey(privateKeyPem, passcode) {
    const salt = this.generateSalt();
    const derivedKey = this.deriveKeyFromPasscode(passcode, salt);
    
    const encrypted = this.encrypt(privateKeyPem, derivedKey);
    
    // Format: salt:iv:authTag:encryptedKey
    return {
      encryptedPrivateKey: `${salt.toString('base64')}:${encrypted.encrypted}`,
      salt: salt.toString('base64')
    };
  }

  /**
   * Decrypt user's private key with their device passcode
   */
  decryptPrivateKey(encryptedPrivateKey, passcode) {
    const parts = encryptedPrivateKey.split(':');
    const salt = Buffer.from(parts[0], 'base64');
    const encryptedData = parts[1];
    
    const derivedKey = this.deriveKeyFromPasscode(passcode, salt);
    
    return this.decrypt(encryptedData, derivedKey);
  }

  /**
   * Encrypt medical record
   * Returns structure for database storage
   */
  encryptMedicalRecord(recordData, userPublicKey) {
    // 1. Generate unique key for this record
    const recordKey = this.generateRecordKey();
    
    // 2. Encrypt the record data
    const encryptedData = this.encrypt(
      typeof recordData === 'string' ? recordData : JSON.stringify(recordData),
      recordKey
    );
    
    // 3. Encrypt the record key with user's public key
    const encryptedKey = this.encryptWithPublicKey(
      recordKey.toString('base64'),
      userPublicKey
    );
    
    // 4. Compute hash for integrity
    const dataHash = this.computeHash(recordData);
    
    return {
      encryptedData: encryptedData.encrypted,
      encryptedKey,
      dataHash,
      algorithm: ALGORITHMS.SYMMETRIC
    };
  }

  /**
   * Decrypt medical record (requires user's private key)
   */
  decryptMedicalRecord(encryptedData, encryptedKey, userPrivateKey) {
    // 1. Decrypt the record key
    const recordKeyBase64 = this.decryptWithPrivateKey(encryptedKey, userPrivateKey);
    const recordKey = Buffer.from(recordKeyBase64, 'base64');
    
    // 2. Decrypt the record data
    const decryptedJson = this.decrypt(encryptedData, recordKey);
    
    // 3. Parse and return
    try {
      return JSON.parse(decryptedJson);
    } catch {
      return decryptedJson;
    }
  }

  /**
   * Encrypt document file
   * Similar to medical records but for file storage
   */
  encryptDocument(fileBuffer, userPublicKey) {
    // Generate unique file key
    const fileKey = this.generateRecordKey();
    
    // Encrypt file content
    const iv = this.generateIV();
    const cipher = crypto.createCipheriv(ALGORITHMS.SYMMETRIC, fileKey, iv);
    
    const encrypted = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
    const authTag = cipher.getAuthTag();
    
    // Combine: iv + authTag + encrypted
    const encryptedBuffer = Buffer.concat([iv, authTag, encrypted]);
    
    // Encrypt file key with user's public key
    const encryptedKey = this.encryptWithPublicKey(
      fileKey.toString('base64'),
      userPublicKey
    );
    
    // Compute file hash
    const fileHash = crypto.createHash(ALGORITHMS.HASH).update(encryptedBuffer).digest('hex');
    
    return {
      encryptedBuffer,
      encryptedKey,
      fileHash,
      originalSize: fileBuffer.length,
      algorithm: ALGORITHMS.SYMMETRIC
    };
  }

  /**
   * Decrypt document file
   */
  decryptDocument(encryptedBuffer, encryptedKey, userPrivateKey) {
    // Decrypt file key
    const fileKeyBase64 = this.decryptWithPrivateKey(encryptedKey, userPrivateKey);
    const fileKey = Buffer.from(fileKeyBase64, 'base64');
    
    // Extract IV, authTag, and encrypted data
    const iv = encryptedBuffer.slice(0, KEY_SIZES.IV);
    const authTag = encryptedBuffer.slice(KEY_SIZES.IV, KEY_SIZES.IV + KEY_SIZES.AUTH_TAG);
    const encrypted = encryptedBuffer.slice(KEY_SIZES.IV + KEY_SIZES.AUTH_TAG);
    
    // Decrypt
    const decipher = crypto.createDecipheriv(ALGORITHMS.SYMMETRIC, fileKey, iv);
    decipher.setAuthTag(authTag);
    
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  }

  // ============================================
  // HASHING & INTEGRITY
  // ============================================

  /**
   * Compute SHA-256 hash of data
   */
  computeHash(data) {
    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    return crypto.createHash(ALGORITHMS.HASH).update(dataString).digest('hex');
  }

  /**
   * Compute HMAC for integrity verification
   */
  computeHMAC(data, key) {
    return crypto.createHmac(ALGORITHMS.HASH, key).update(data).digest('hex');
  }

  /**
   * Verify data integrity
   */
  verifyIntegrity(data, expectedHash) {
    const computedHash = this.computeHash(data);
    return computedHash === expectedHash;
  }

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================

  /**
   * Generate secure random token
   */
  generateSecureToken(length = 32) {
    return crypto.randomBytes(length).toString('base64url');
  }

  /**
   * Generate recovery phrase (simplified BIP39)
   */
  generateRecoveryPhrase() {
    const wordList = [
      'origin', 'health', 'secure', 'medical', 'trust', 'family', 'care',
      'future', 'life', 'data', 'vault', 'identity', 'encrypted', 'safe',
      'emergency', 'record', 'hospital', 'doctor', 'patient', 'privacy',
      'verify', 'sign', 'key', 'access', 'guardian', 'child', 'parent',
      'spouse', 'share', 'backup', 'restore', 'recovery', 'verify'
    ];
    
    const phrase = [];
    for (let i = 0; i < 12; i++) {
      const randomIndex = crypto.randomInt(0, wordList.length);
      phrase.push(wordList[randomIndex]);
    }
    
    return phrase.join(' ');
  }

  /**
   * Hash recovery phrase for storage (not the phrase itself)
   */
  hashRecoveryPhrase(phrase) {
    return crypto.createHash(ALGORITHMS.HASH).update(phrase).digest('hex');
  }

  /**
   * Verify recovery phrase
   */
  verifyRecoveryPhrase(phrase, storedHash) {
    const computedHash = this.hashRecoveryPhrase(phrase);
    return computedHash === storedHash;
  }

  /**
   * Constant-time comparison to prevent timing attacks
   */
  secureCompare(a, b) {
    return crypto.timingSafeEqual(
      Buffer.from(a),
      Buffer.from(b)
    );
  }
}

// Export singleton instance
module.exports = {
  EncryptionService,
  ALGORITHMS,
  KEY_SIZES
};
