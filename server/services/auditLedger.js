/**
 * Immutable Audit Ledger Service
 * Hash-linked chain for tamper-evident logging
 * Compliant with Digital Health Act (2023) Section 37
 * ODPC audit-ready
 */

const crypto = require('crypto');
const { pool } = require('../config/database');

class AuditLedger {
  constructor() {
    this.GENESIS_HASH = '0'.repeat(64);
  }

  /**
   * Get the latest hash from the chain
   * @returns {Promise<string>} Latest hash or genesis hash
   */
  async getLatestHash() {
    try {
      const result = await pool.query(
        'SELECT payload_hash FROM audit_chain ORDER BY log_id DESC LIMIT 1'
      );
      return result.rows[0]?.payload_hash || this.GENESIS_HASH;
    } catch (error) {
      console.error('Error getting latest hash:', error);
      return this.GENESIS_HASH;
    }
  }

  /**
   * Log an event to the immutable chain
   * @param {string} eventType - Type of event (CONSENT_GRANTED, DATA_ACCESSED, etc.)
   * @param {string} patientUPI - Patient's National UPI
   * @param {string} actorId - Who performed the action (provider UPI, patient UPI, system)
   * @param {Object} actionDetails - Details of the action
   * @param {string} resourceType - FHIR resource type affected
   * @param {string} resourceId - Specific resource ID
   * @returns {Promise<Object>} Log entry with hash
   */
  async logEvent(eventType, patientUPI, actorId, actionDetails, resourceType = null, resourceId = null) {
    try {
      // Get previous hash
      const previousHash = await this.getLatestHash();
      
      // Create timestamp
      const timestamp = new Date().toISOString();
      
      // Build payload
      const payload = {
        event_type: eventType,
        patient_upi: patientUPI,
        actor_id: actorId,
        resource_type: resourceType,
        resource_id: resourceId,
        details: actionDetails,
        timestamp: timestamp,
        previous_hash: previousHash
      };
      
      // Calculate current hash (SHA-256 of sorted JSON payload)
      const payloadString = JSON.stringify(payload, Object.keys(payload).sort());
      const currentHash = crypto.createHash('sha256').update(payloadString).digest('hex');
      
      // Insert into database
      const result = await pool.query(
        `INSERT INTO audit_chain (
          event_type, 
          payload_hash, 
          previous_hash, 
          patient_upi, 
          actor_id, 
          resource_type,
          resource_id,
          details, 
          timestamp,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        RETURNING log_id, payload_hash`,
        [
          eventType,
          currentHash,
          previousHash,
          patientUPI,
          actorId,
          resourceType,
          resourceId,
          JSON.stringify(actionDetails),
          timestamp
        ]
      );
      
      const logEntry = result.rows[0];
      
      console.log(`[AUDIT] ${eventType} logged | Patient: ${patientUPI} | Hash: ${currentHash.substring(0, 16)}...`);
      
      return {
        logId: logEntry.log_id,
        hash: currentHash,
        previousHash: previousHash,
        timestamp: timestamp
      };
      
    } catch (error) {
      console.error('Error logging to audit chain:', error);
      throw new Error(`Audit logging failed: ${error.message}`);
    }
  }

  /**
   * Verify the integrity of the entire chain
   * @returns {Promise<Object>} Verification result
   */
  async verifyChain() {
    try {
      const result = await pool.query(
        'SELECT log_id, event_type, payload_hash, previous_hash, details, timestamp FROM audit_chain ORDER BY log_id ASC'
      );
      
      const entries = result.rows;
      let isValid = true;
      let invalidBlocks = [];
      let previousHash = this.GENESIS_HASH;
      
      for (const entry of entries) {
        // Reconstruct payload
        const payload = {
          event_type: entry.event_type,
          patient_upi: entry.patient_upi,
          actor_id: entry.actor_id,
          resource_type: entry.resource_type,
          resource_id: entry.resource_id,
          details: entry.details,
          timestamp: entry.timestamp,
          previous_hash: entry.previous_hash
        };
        
        // Recalculate hash
        const payloadString = JSON.stringify(payload, Object.keys(payload).sort());
        const calculatedHash = crypto.createHash('sha256').update(payloadString).digest('hex');
        
        // Verify hash matches
        if (calculatedHash !== entry.payload_hash) {
          isValid = false;
          invalidBlocks.push({
            logId: entry.log_id,
            expectedHash: entry.payload_hash,
            calculatedHash: calculatedHash,
            error: 'Hash mismatch - data may have been tampered'
          });
        }
        
        // Verify chain linkage
        if (entry.previous_hash !== previousHash) {
          isValid = false;
          invalidBlocks.push({
            logId: entry.log_id,
            expectedPrevious: previousHash,
            actualPrevious: entry.previous_hash,
            error: 'Chain broken - previous hash mismatch'
          });
        }
        
        previousHash = entry.payload_hash;
      }
      
      return {
        isValid,
        totalBlocks: entries.length,
        invalidBlocks,
        lastVerifiedHash: previousHash
      };
      
    } catch (error) {
      console.error('Error verifying chain:', error);
      throw new Error(`Chain verification failed: ${error.message}`);
    }
  }

  /**
   * Get audit trail for a specific patient
   * @param {string} patientUPI 
   * @param {Object} filters - Optional filters (date range, event type)
   * @returns {Promise<Array>} Audit trail entries
   */
  async getPatientAuditTrail(patientUPI, filters = {}) {
    try {
      let query = `
        SELECT 
          log_id,
          event_type,
          payload_hash,
          actor_id,
          resource_type,
          resource_id,
          details,
          timestamp,
          created_at
        FROM audit_chain 
        WHERE patient_upi = $1
      `;
      
      const params = [patientUPI];
      let paramIndex = 2;
      
      // Add date range filter
      if (filters.startDate) {
        query += ` AND timestamp >= $${paramIndex}`;
        params.push(filters.startDate);
        paramIndex++;
      }
      
      if (filters.endDate) {
        query += ` AND timestamp <= $${paramIndex}`;
        params.push(filters.endDate);
        paramIndex++;
      }
      
      // Add event type filter
      if (filters.eventTypes && filters.eventTypes.length > 0) {
        query += ` AND event_type = ANY($${paramIndex})`;
        params.push(filters.eventTypes);
        paramIndex++;
      }
      
      // Add actor filter
      if (filters.actorId) {
        query += ` AND actor_id = $${paramIndex}`;
        params.push(filters.actorId);
        paramIndex++;
      }
      
      query += ` ORDER BY timestamp DESC`;
      
      // Add limit
      if (filters.limit) {
        query += ` LIMIT $${paramIndex}`;
        params.push(filters.limit);
      }
      
      const result = await pool.query(query, params);
      
      return result.rows.map(row => ({
        logId: row.log_id,
        eventType: row.event_type,
        hash: row.payload_hash,
        actorId: row.actor_id,
        resourceType: row.resource_type,
        resourceId: row.resource_id,
        details: row.details,
        timestamp: row.timestamp,
        createdAt: row.created_at
      }));
      
    } catch (error) {
      console.error('Error getting patient audit trail:', error);
      throw new Error(`Failed to retrieve audit trail: ${error.message}`);
    }
  }

  /**
   * Get all access events for a specific resource
   * @param {string} resourceType 
   * @param {string} resourceId 
   * @returns {Promise<Array>} Access events
   */
  async getResourceAccessHistory(resourceType, resourceId) {
    try {
      const result = await pool.query(
        `SELECT 
          log_id,
          event_type,
          actor_id,
          patient_upi,
          details,
          timestamp
        FROM audit_chain 
        WHERE resource_type = $1 AND resource_id = $2
        ORDER BY timestamp DESC`,
        [resourceType, resourceId]
      );
      
      return result.rows;
      
    } catch (error) {
      console.error('Error getting resource access history:', error);
      throw new Error(`Failed to retrieve resource history: ${error.message}`);
    }
  }

  /**
   * Get consent events for a patient (for ODPC audit)
   * @param {string} patientUPI 
   * @returns {Promise<Array>} Consent events
   */
  async getConsentHistory(patientUPI) {
    return this.getPatientAuditTrail(patientUPI, {
      eventTypes: [
        'CONSENT_GRANTED',
        'CONSENT_REVOKED',
        'CONSENT_EXPIRED',
        'CONSENT_DENIED',
        'DATA_SHARED'
      ]
    });
  }

  /**
   * Generate ODPC compliance report
   * @param {string} patientUPI 
   * @returns {Promise<Object>} Compliance report
   */
  async generateComplianceReport(patientUPI) {
    try {
      // Get all events for patient
      const allEvents = await this.getPatientAuditTrail(patientUPI);
      
      // Calculate statistics
      const stats = {
        totalEvents: allEvents.length,
        consentGrants: allEvents.filter(e => e.eventType === 'CONSENT_GRANTED').length,
        consentRevocations: allEvents.filter(e => e.eventType === 'CONSENT_REVOKED').length,
        dataAccesses: allEvents.filter(e => e.eventType === 'DATA_ACCESSED').length,
        uniqueProviders: [...new Set(allEvents.map(e => e.actorId))].length,
        chainIntegrity: await this.verifyChain()
      };
      
      // Get latest consent status
      const latestConsent = allEvents.find(e => 
        e.eventType === 'CONSENT_GRANTED' || e.eventType === 'CONSENT_REVOKED'
      );
      
      return {
        patientUPI,
        generatedAt: new Date().toISOString(),
        statistics: stats,
        currentConsentStatus: latestConsent?.eventType === 'CONSENT_GRANTED' ? 'Active' : 'Revoked',
        events: allEvents.slice(0, 100), // Last 100 events
        chainValid: stats.chainIntegrity.isValid
      };
      
    } catch (error) {
      console.error('Error generating compliance report:', error);
      throw new Error(`Failed to generate compliance report: ${error.message}`);
    }
  }
}

// Export singleton instance
const auditLedger = new AuditLedger();

module.exports = { AuditLedger, auditLedger };
