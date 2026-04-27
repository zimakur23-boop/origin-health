/**
 * ORIGIN Cryptographic Identity System
 * Key-based ownership instead of passwords
 * Every action cryptographically signed
 */

const crypto = require('crypto');
const { logger } = require('./logger');

// Key algorithms
const KEY_ALGORITHM = 'ed25519'; // Modern, fast, secure
const SIGNATURE_ALGORITHM = 'sha256';

/**
 * Cryptographic Identity Manager
 * Handles key generation, signing, and verification
 */
class CryptoIdentityManager {
  constructor() {
    this.identities = new Map(); // Stores public keys
    this.keyPairs = new Map(); // In-memory only for demo (HSM in production)
  }

  /**
   * Create new cryptographic identity
   * Returns keys to user (server NEVER stores private key in production)
   */
  createIdentity(identityData) {
    // Generate Ed25519 key pair
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519', {
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' }
    });

    const identityId = this.generateIdentityId();
    
    const identity = {
      id: identityId,
      type: identityData.type || 'individual', // 'individual', 'hospital', 'doctor'
      status: 'active',
      
      // Public key stored (safe to share)
      publicKey,
      
      // Identity attributes
      profile: {
        name: identityData.name,
        dateOfBirth: identityData.dateOfBirth,
        country: identityData.country,
        ...identityData.profile
      },
      
      // Key metadata
      keyMetadata: {
        algorithm: KEY_ALGORITHM,
        createdAt: new Date().toISOString(),
        expiresAt: this.calculateKeyExpiry(),
        keyVersion: 1
      },
      
      // Delegation (family access)
      delegations: [],
      
      // Security
      lastRotation: null,
      revocation: null,
      
      // Audit
      createdAt: new Date().toISOString()
    };

    // Store identity (public key only)
    this.identities.set(identityId, identity);
    
    // In DEMO: Store key pair (in production, give to user immediately)
    this.keyPairs.set(identityId, { privateKey, publicKey });

    logger.info(`Identity created: ${identityId} (${identity.type})`);

    return {
      identity,
      privateKey, // CRITICAL: In production, NEVER store this server-side
      recoveryPhrase: this.generateRecoveryPhrase()
    };
  }

  /**
   * Sign data with identity's private key
   * Used for: medical entries, access grants, corrections
   */
  sign(identityId, data) {
    const keyPair = this.keyPairs.get(identityId);
    if (!keyPair) {
      throw new Error(`Private key not available for ${identityId}`);
    }

    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    
    const signature = crypto.sign(
      null, // Ed25519 doesn't need digest algorithm
      Buffer.from(dataString),
      keyPair.privateKey
    );

    return {
      signature: signature.toString('base64'),
      timestamp: new Date().toISOString(),
      algorithm: KEY_ALGORITHM,
      identityId
    };
  }

  /**
   * Verify signature
   * Used by: hospitals, audit system, other users
   */
  verify(identityId, data, signature) {
    const identity = this.identities.get(identityId);
    if (!identity) {
      return { valid: false, reason: 'identity_not_found' };
    }

    if (identity.status !== 'active') {
      return { valid: false, reason: `identity_${identity.status}` };
    }

    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    
    try {
      const isValid = crypto.verify(
        null,
        Buffer.from(dataString),
        identity.publicKey,
        Buffer.from(signature, 'base64')
      );

      return {
        valid: isValid,
        identityId,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return { valid: false, reason: 'signature_verification_failed' };
    }
  }

  /**
   * Create delegation (family member access)
   * Parent delegates access to child's data
   */
  createDelegation(parentId, childId, permissions, expiryDays = 365) {
    const parent = this.identities.get(parentId);
    const child = this.identities.get(childId);

    if (!parent || !child) {
      throw new Error('Parent or child identity not found');
    }

    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + expiryDays);

    const delegation = {
      id: `dlg_${Date.now()}`,
      parentId,
      childId,
      permissions: {
        view: permissions.view || false,
        edit: permissions.edit || false,
        share: permissions.share || false,
        emergency: permissions.emergency !== false // Default true
      },
      createdAt: new Date().toISOString(),
      expiresAt: expiryDate.toISOString(),
      status: 'active',
      
      // Cryptographic delegation signature
      parentSignature: this.sign(parentId, {
        action: 'create_delegation',
        childId,
        permissions,
        expiresAt: expiryDate.toISOString()
      })
    };

    // Add to parent
    parent.delegations.push(delegation);

    // Add to child
    child.parentDelegations = child.parentDelegations || [];
    child.parentDelegations.push(delegation.id);

    logger.info(`Delegation created: ${delegation.id} (${parentId} → ${childId})`);

    return delegation;
  }

  /**
   * Verify delegation for access
   */
  verifyDelegation(delegationId, action) {
    // Find delegation across all identities
    for (const identity of this.identities.values()) {
      const delegation = identity.delegations?.find(d => d.id === delegationId);
      
      if (delegation) {
        // Check expiry
        if (new Date() > new Date(delegation.expiresAt)) {
          return { valid: false, reason: 'delegation_expired' };
        }

        // Check status
        if (delegation.status !== 'active') {
          return { valid: false, reason: `delegation_${delegation.status}` };
        }

        // Check permission
        if (!delegation.permissions[action]) {
          return { valid: false, reason: 'permission_denied' };
        }

        // Verify parent's signature
        const sigVerify = this.verify(
          delegation.parentId,
          {
            action: 'create_delegation',
            childId: delegation.childId,
            permissions: delegation.permissions,
            expiresAt: delegation.expiresAt
          },
          delegation.parentSignature.signature
        );

        if (!sigVerify.valid) {
          return { valid: false, reason: 'invalid_delegation_signature' };
        }

        return {
          valid: true,
          delegation,
          parentId: delegation.parentId,
          childId: delegation.childId
        };
      }
    }

    return { valid: false, reason: 'delegation_not_found' };
  }

  /**
   * Revoke delegation
   */
  revokeDelegation(delegationId, revokerId) {
    for (const identity of this.identities.values()) {
      const delegationIndex = identity.delegations?.findIndex(d => d.id === delegationId);
      
      if (delegationIndex !== -1) {
        const delegation = identity.delegations[delegationIndex];
        
        // Verify revoker is parent
        if (revokerId !== delegation.parentId) {
          return { success: false, error: 'only_parent_can_revoke' };
        }

        // Create revocation signature
        const revocation = this.sign(revokerId, {
          action: 'revoke_delegation',
          delegationId,
          revokedAt: new Date().toISOString()
        });

        delegation.status = 'revoked';
        delegation.revokedAt = new Date().toISOString();
        delegation.revokedBy = revokerId;
        delegation.revocationSignature = revocation;

        return { success: true, delegation };
      }
    }

    return { success: false, error: 'delegation_not_found' };
  }

  /**
   * Rotate keys (security best practice)
   */
  rotateKeys(identityId) {
    const identity = this.identities.get(identityId);
    if (!identity) {
      throw new Error('Identity not found');
    }

    // Generate new key pair
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519', {
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' }
    });

    // Archive old public key
    identity.keyHistory = identity.keyHistory || [];
    identity.keyHistory.push({
      publicKey: identity.publicKey,
      version: identity.keyMetadata.keyVersion,
      rotatedAt: new Date().toISOString()
    });

    // Update to new key
    identity.publicKey = publicKey;
    identity.keyMetadata.keyVersion++;
    identity.keyMetadata.rotatedAt = new Date().toISOString();
    identity.lastRotation = new Date().toISOString();

    // Update key pair storage (demo only)
    this.keyPairs.set(identityId, { privateKey, publicKey });

    logger.info(`Keys rotated: ${identityId} (v${identity.keyMetadata.keyVersion})`);

    return {
      identityId,
      newPublicKey: publicKey,
      version: identity.keyMetadata.keyVersion,
      privateKey // Return to user in production
    };
  }

  /**
   * Emergency access (limited, time-bound)
   */
  grantEmergencyAccess(identityId, hospitalId, durationMinutes = 30) {
    const identity = this.identities.get(identityId);
    if (!identity) {
      throw new Error('Identity not found');
    }

    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + durationMinutes);

    const emergencyToken = {
      id: `emg_${Date.now()}`,
      type: 'emergency_access',
      identityId,
      hospitalId,
      createdAt: new Date().toISOString(),
      expiresAt: expiry.toISOString(),
      permissions: ['view_emergency_data', 'read_timeline'],
      signature: this.sign(identityId, {
        action: 'emergency_access',
        hospitalId,
        expiresAt: expiry.toISOString()
      })
    };

    logger.info(`Emergency access granted: ${emergencyToken.id} for ${identityId}`);

    return emergencyToken;
  }

  /**
   * Verify emergency access token
   */
  verifyEmergencyToken(token) {
    if (new Date() > new Date(token.expiresAt)) {
      return { valid: false, reason: 'token_expired' };
    }

    const verify = this.verify(
      token.identityId,
      {
        action: 'emergency_access',
        hospitalId: token.hospitalId,
        expiresAt: token.expiresAt
      },
      token.signature.signature
    );

    return {
      valid: verify.valid,
      identityId: token.identityId,
      hospitalId: token.hospitalId,
      permissions: token.permissions,
      expiresAt: token.expiresAt
    };
  }

  // Helper methods
  generateIdentityId() {
    return `ORG-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  }

  generateRecoveryPhrase() {
    // BIP39-style recovery phrase (simplified)
    const words = [
      'origin', 'health', 'identity', 'secure', 'medical', 'trust',
      'family', 'care', 'future', 'life', 'data', 'vault'
    ];
    const phrase = [];
    for (let i = 0; i < 12; i++) {
      phrase.push(words[Math.floor(Math.random() * words.length)]);
    }
    return phrase.join(' ');
  }

  calculateKeyExpiry() {
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 2); // 2 year key lifetime
    return expiry.toISOString();
  }

  getIdentity(identityId) {
    const identity = this.identities.get(identityId);
    if (!identity) return null;

    // Return without sensitive data
    const { publicKey, ...safeIdentity } = identity;
    return {
      ...safeIdentity,
      hasPublicKey: !!publicKey,
      keyVersion: identity.keyMetadata?.keyVersion
    };
  }

  listIdentities() {
    return Array.from(this.identities.keys()).map(id => this.getIdentity(id));
  }
}

/**
 * Hospital Identity Manager
 * Specialized for hospital/doctor identities
 */
class HospitalIdentityManager extends CryptoIdentityManager {
  createHospitalIdentity(hospitalData) {
    const identity = this.createIdentity({
      type: 'hospital',
      name: hospitalData.name,
      country: hospitalData.country,
      profile: {
        licenseNumber: hospitalData.licenseNumber,
        accreditation: hospitalData.accreditation,
        specialties: hospitalData.specialties || [],
        address: hospitalData.address
      }
    });

    // Add hospital-specific metadata
    identity.identity.hospitalMetadata = {
      verified: false,
      verifiedAt: null,
      trustScore: 0,
      entryCount: 0
    };

    return identity;
  }

  /**
   * Sign medical entry as hospital
   */
  signMedicalEntry(hospitalId, entryData, doctorId) {
    const hospital = this.identities.get(hospitalId);
    if (!hospital) {
      throw new Error('Hospital identity not found');
    }

    const signedData = {
      ...entryData,
      hospitalId,
      doctorId,
      signedAt: new Date().toISOString()
    };

    const signature = this.sign(hospitalId, signedData);

    return {
      data: signedData,
      signature,
      verifiable: true
    };
  }
}

module.exports = {
  CryptoIdentityManager,
  HospitalIdentityManager,
  KEY_ALGORITHM
};
