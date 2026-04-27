/**
 * ORIGIN Immutable Medical History Ledger
 * Append-only, cryptographically chained records
 * No silent edits - only corrections as new entries
 */

const crypto = require('crypto');
const { logger } = require('./logger');

// Genesis hash for new ledgers
const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

/**
 * Create a new medical history ledger for an identity
 */
class MedicalLedger {
  constructor(identityId) {
    this.identityId = identityId;
    this.entries = [];
    this.genesisHash = GENESIS_HASH;
    this.createdAt = new Date().toISOString();
  }

  /**
   * Add a new medical event to the ledger
   * Events are immutable - they can never be deleted or modified
   */
  addEntry(entryData) {
    const previousHash = this.getLastHash();
    
    const entry = {
      id: this.generateEntryId(),
      identityId: this.identityId,
      sequence: this.entries.length,
      timestamp: new Date().toISOString(),
      type: entryData.type, // 'diagnosis', 'vaccination', 'lab', 'prescription', etc.
      
      // Medical data
      data: entryData.data,
      
      // Source attribution (CRITICAL for trust)
      source: {
        type: entryData.source?.type || 'unknown', // 'hospital', 'clinic', 'patient', 'lab'
        id: entryData.source?.id, // Hospital ID
        name: entryData.source?.name,
        doctor: {
          id: entryData.source?.doctor?.id,
          name: entryData.source?.doctor?.name,
          license: entryData.source?.doctor?.license
        },
        verified: entryData.source?.verified || false
      },
      
      // Digital signature
      signature: entryData.signature || null,
      
      // Status tracking
      status: 'active', // 'active', 'disputed', 'superseded'
      
      // Conflict detection
      conflicts: [],
      
      // Ledger chain
      previousHash,
      integrity: null // Computed below
    };

    // Compute integrity hash
    entry.integrity = this.computeHash(entry);
    
    // Add to ledger
    this.entries.push(entry);
    
    logger.info(`Ledger entry added: ${entry.id} for ${this.identityId}`);
    
    return entry;
  }

  /**
   * Add a correction entry
   * Original entry stays - correction is appended
   */
  addCorrection(originalEntryId, correctionData, source) {
    // Find original entry
    const originalEntry = this.entries.find(e => e.id === originalEntryId);
    if (!originalEntry) {
      throw new Error(`Original entry ${originalEntryId} not found`);
    }

    // Mark original as superseded
    originalEntry.status = 'superseded';
    originalEntry.supersededBy = null; // Will be set after we create correction

    // Create correction entry
    const correction = this.addEntry({
      type: 'correction',
      data: {
        correctsEntry: originalEntryId,
        originalData: originalEntry.data,
        correctedData: correctionData,
        reason: correctionData.reason || 'Correction submitted',
        correctionType: correctionData.correctionType || 'update' // 'update', 'dispute', 'reversal'
      },
      source
    });

    // Link original to correction
    originalEntry.supersededBy = correction.id;

    logger.info(`Correction added: ${correction.id} correcting ${originalEntryId}`);

    return correction;
  }

  /**
   * Add a dispute entry
   * Patient disputes without deleting original
   */
  addDispute(entryId, disputeReason, patientId) {
    const entry = this.entries.find(e => e.id === entryId);
    if (!entry) {
      throw new Error(`Entry ${entryId} not found`);
    }

    // Mark as disputed
    entry.status = 'disputed';
    entry.dispute = {
      raisedBy: patientId,
      reason: disputeReason,
      raisedAt: new Date().toISOString(),
      status: 'open' // 'open', 'investigating', 'resolved'
    };

    // Add dispute as new ledger entry
    const disputeEntry = this.addEntry({
      type: 'dispute',
      data: {
        disputedEntry: entryId,
        reason: disputeReason,
        originalSource: entry.source,
        patientAssertions: []
      },
      source: {
        type: 'patient',
        id: patientId,
        name: 'Patient Dispute'
      }
    });

    logger.info(`Dispute added: ${disputeEntry.id} for entry ${entryId}`);

    return disputeEntry;
  }

  /**
   * Detect conflicts between entries
   * Same condition/diagnosis with different data
   */
  detectConflicts() {
    const conflicts = [];
    const conditionMap = new Map();

    // Group entries by condition type
    for (const entry of this.entries) {
      if (entry.type === 'diagnosis' || entry.type === 'condition') {
        const condition = entry.data.condition || entry.data.name;
        if (!conditionMap.has(condition)) {
          conditionMap.set(condition, []);
        }
        conditionMap.get(condition).push(entry);
      }
    }

    // Find conflicting entries
    for (const [condition, entries] of conditionMap) {
      if (entries.length > 1) {
        // Check for contradictory data
        const diagnoses = entries.map(e => e.data.diagnosis || e.data.result);
        const uniqueDiagnoses = [...new Set(diagnoses)];
        
        if (uniqueDiagnoses.length > 1) {
          conflicts.push({
            type: 'contradictory_diagnoses',
            condition,
            entries: entries.map(e => ({
              id: e.id,
              source: e.source,
              data: e.data,
              timestamp: e.timestamp
            })),
            detectedAt: new Date().toISOString()
          });

          // Mark entries as conflicting
          for (const entry of entries) {
            if (!entry.conflicts.includes(condition)) {
              entry.conflicts.push(condition);
            }
          }
        }
      }
    }

    return conflicts;
  }

  /**
   * Get entry by ID
   */
  getEntry(entryId) {
    const entry = this.entries.find(e => e.id === entryId);
    if (!entry) return null;

    // Return with full context
    return {
      ...entry,
      isCorrected: entry.status === 'superseded',
      isDisputed: entry.status === 'disputed',
      correction: entry.supersededBy ? this.getEntry(entry.supersededBy) : null,
      disputeDetails: entry.dispute || null
    };
  }

  /**
   * Get all entries
   * Filter options: type, source, date range
   */
  getEntries(filters = {}) {
    let entries = [...this.entries];

    // Apply filters
    if (filters.type) {
      entries = entries.filter(e => e.type === filters.type);
    }

    if (filters.source) {
      entries = entries.filter(e => e.source?.id === filters.source);
    }

    if (filters.fromDate) {
      entries = entries.filter(e => new Date(e.timestamp) >= new Date(filters.fromDate));
    }

    if (filters.toDate) {
      entries = entries.filter(e => new Date(e.timestamp) <= new Date(filters.toDate));
    }

    if (filters.activeOnly) {
      entries = entries.filter(e => e.status === 'active');
    }

    // Sort by sequence
    entries.sort((a, b) => a.sequence - b.sequence);

    // Add context to each entry
    return entries.map(entry => ({
      ...entry,
      isCorrected: entry.status === 'superseded',
      isDisputed: entry.status === 'disputed',
      hasConflicts: entry.conflicts.length > 0
    }));
  }

  /**
   * Get timeline view - chronological medical history
   */
  getTimeline() {
    return this.entries
      .filter(e => e.status === 'active' || e.status === 'disputed')
      .map(entry => ({
        date: entry.timestamp,
        type: entry.type,
        title: this.getEntryTitle(entry),
        source: entry.source.name || entry.source.type,
        data: entry.data,
        hasDispute: entry.status === 'disputed',
        hasConflicts: entry.conflicts.length > 0,
        entryId: entry.id
      }));
  }

  /**
   * Verify ledger integrity
   * Detect any tampering attempts
   */
  verifyIntegrity() {
    const issues = [];

    // Check each entry's hash
    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      const computedHash = this.computeHash(entry);
      
      if (computedHash !== entry.integrity) {
        issues.push({
          type: 'hash_mismatch',
          entryId: entry.id,
          sequence: entry.sequence,
          expected: entry.integrity,
          actual: computedHash,
          severity: 'critical'
        });
      }
    }

    // Verify chain links
    for (let i = 1; i < this.entries.length; i++) {
      const current = this.entries[i];
      const previous = this.entries[i - 1];
      
      if (current.previousHash !== previous.integrity) {
        issues.push({
          type: 'chain_break',
          entryId: current.id,
          sequence: current.sequence,
          expectedPrevious: previous.integrity,
          actualPrevious: current.previousHash,
          severity: 'critical'
        });
      }
    }

    return {
      isValid: issues.length === 0,
      totalEntries: this.entries.length,
      issues,
      lastVerified: new Date().toISOString()
    };
  }

  /**
   * Export ledger for patient data portability
   */
  export() {
    const integrity = this.verifyIntegrity();
    
    return {
      identityId: this.identityId,
      exportDate: new Date().toISOString(),
      totalEntries: this.entries.length,
      ledgerIntegrity: integrity.isValid,
      entries: this.entries,
      conflicts: this.detectConflicts(),
      exportHash: this.computeExportHash()
    };
  }

  // Helper methods
  generateEntryId() {
    return `evt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  }

  getLastHash() {
    if (this.entries.length === 0) {
      return this.genesisHash;
    }
    return this.entries[this.entries.length - 1].integrity;
  }

  computeHash(entry) {
    const data = JSON.stringify({
      sequence: entry.sequence,
      timestamp: entry.timestamp,
      type: entry.type,
      data: entry.data,
      source: entry.source,
      previousHash: entry.previousHash
    });

    return crypto
      .createHash('sha256')
      .update(data)
      .digest('hex');
  }

  computeExportHash() {
    const data = JSON.stringify(this.entries.map(e => e.integrity));
    return crypto
      .createHash('sha256')
      .update(data)
      .digest('hex');
  }

  getEntryTitle(entry) {
    const titles = {
      diagnosis: entry.data.condition || entry.data.name || 'Diagnosis',
      vaccination: `Vaccination: ${entry.data.vaccine}`,
      lab: `Lab: ${entry.data.test}`,
      prescription: `Prescription: ${entry.data.medication}`,
      visit: `Visit: ${entry.data.hospital}`,
      correction: `Correction of ${entry.data.correctsEntry}`,
      dispute: `Dispute: ${entry.data.reason}`,
      birth: 'Birth Record'
    };
    
    return titles[entry.type] || entry.type;
  }
}

/**
 * Ledger Manager - manages all medical ledgers
 */
class LedgerManager {
  constructor() {
    this.ledgers = new Map();
  }

  getOrCreateLedger(identityId) {
    if (!this.ledgers.has(identityId)) {
      this.ledgers.set(identityId, new MedicalLedger(identityId));
    }
    return this.ledgers.get(identityId);
  }

  getLedger(identityId) {
    return this.ledgers.get(identityId);
  }

  verifyAll() {
    const results = [];
    for (const [identityId, ledger] of this.ledgers) {
      results.push({
        identityId,
        ...ledger.verifyIntegrity()
      });
    }
    return results;
  }
}

module.exports = {
  MedicalLedger,
  LedgerManager,
  GENESIS_HASH
};
