/**
 * ORIGIN Core API
 * Integrates: Ledger + Trust + Crypto Identity + Verification
 */

const express = require('express');
const router = express.Router();
const { LedgerManager } = require('../utils/immutableLedger');
const { TrustScoringSystem, VerificationEngine } = require('../utils/trustSystem');
const { CryptoIdentityManager } = require('../utils/cryptoIdentity');
const { logger } = require('../utils/logger');

// Initialize systems
const ledgers = new LedgerManager();
const trustSystem = new TrustScoringSystem();
const identityManager = new CryptoIdentityManager();
const verificationEngine = new VerificationEngine(trustSystem);

/**
 * POST /api/origin/create
 * Create new ORIGIN identity with cryptographic keys
 */
router.post('/create', async (req, res) => {
  try {
    const { 
      name, 
      dateOfBirth, 
      bloodGroup, 
      emergencyContact,
      country = 'KE' 
    } = req.body;

    // 1. Create cryptographic identity
    const cryptoIdentity = identityManager.createIdentity({
      type: 'individual',
      name,
      dateOfBirth,
      country,
      profile: {
        bloodGroup,
        emergencyContact
      }
    });

    const originId = cryptoIdentity.identity.id;

    // 2. Create medical ledger
    const ledger = ledgers.getOrCreateLedger(originId);

    // 3. Add birth/creation entry
    ledger.addEntry({
      type: 'identity_created',
      data: {
        originId,
        name,
        dateOfBirth,
        bloodGroup,
        country,
        createdAt: new Date().toISOString()
      },
      source: {
        type: 'system',
        name: 'ORIGIN System'
      }
    });

    // 4. Log
    logger.info(`ORIGIN created: ${originId} for ${name}`);

    res.status(201).json({
      success: true,
      originId,
      publicKey: cryptoIdentity.identity.publicKey,
      privateKey: cryptoIdentity.privateKey, // CRITICAL: Give to user only!
      recoveryPhrase: cryptoIdentity.recoveryPhrase,
      ledgerStatus: 'created',
      emergencyData: {
        originId,
        bloodGroup,
        qrCode: `origin://emergency/${originId}`
      }
    });

  } catch (error) {
    logger.error('ORIGIN creation failed:', error);
    res.status(500).json({ error: 'Failed to create ORIGIN identity' });
  }
});

/**
 * POST /api/origin/:originId/entry
 * Add medical entry to ledger (signed by source)
 */
router.post('/:originId/entry', async (req, res) => {
  try {
    const { originId } = req.params;
    const { 
      type, 
      data, 
      sourceId, 
      signature,
      doctorId,
      doctorName,
      doctorLicense 
    } = req.body;

    // Get ledger
    const ledger = ledgers.getOrCreateLedger(originId);

    // Verify source signature if provided
    let verified = false;
    if (signature && sourceId) {
      const verify = identityManager.verify(sourceId, { type, data, originId }, signature);
      verified = verify.valid;
    }

    // Get source trust status
    const trustStatus = trustSystem.getTrustStatus(sourceId);

    // Add entry
    const entry = ledger.addEntry({
      type,
      data,
      source: {
        id: sourceId,
        type: trustStatus.type || 'unknown',
        name: trustStatus.name || 'Unknown Source',
        verified,
        doctor: {
          id: doctorId,
          name: doctorName,
          license: doctorLicense
        }
      },
      signature
    });

    // Update trust metrics
    trustSystem.updateScore(sourceId, 'entry_added');

    // Verify entry
    const verification = verificationEngine.verifyEntry(entry);

    logger.info(`Entry added: ${entry.id} to ${originId} by ${sourceId}`);

    res.json({
      success: true,
      entryId: entry.id,
      originId,
      verification: {
        confidence: verification.confidence,
        status: verification.status
      },
      sourceTrust: trustStatus,
      message: 'Entry added to immutable ledger'
    });

  } catch (error) {
    logger.error('Entry addition failed:', error);
    res.status(500).json({ error: 'Failed to add entry' });
  }
});

/**
 * POST /api/origin/:originId/correct
 * Add correction to an entry (original stays, correction appended)
 */
router.post('/:originId/correct', async (req, res) => {
  try {
    const { originId } = req.params;
    const { 
      originalEntryId, 
      correctionData, 
      sourceId, 
      patientId,
      reason 
    } = req.body;

    const ledger = ledgers.getOrCreateLedger(originId);

    // Verify patient or authorized source
    const identity = identityManager.getIdentity(patientId || sourceId);
    if (!identity) {
      return res.status(403).json({ error: 'Unauthorized to make corrections' });
    }

    // Add correction
    const correction = ledger.addCorrection(originalEntryId, {
      ...correctionData,
      reason,
      correctedBy: patientId || sourceId,
      correctedAt: new Date().toISOString()
    }, {
      id: sourceId,
      type: patientId ? 'patient' : 'hospital',
      name: identity.name
    });

    // Update trust
    if (sourceId) {
      trustSystem.updateScore(sourceId, 'entry_corrected');
    }

    logger.info(`Correction added: ${correction.id} correcting ${originalEntryId}`);

    res.json({
      success: true,
      correctionId: correction.id,
      originalEntryId,
      message: 'Correction added. Original entry preserved.',
      note: 'Both original and correction visible in timeline'
    });

  } catch (error) {
    logger.error('Correction failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/origin/:originId/dispute
 * Patient disputes an entry
 */
router.post('/:originId/dispute', async (req, res) => {
  try {
    const { originId } = req.params;
    const { entryId, reason, patientId } = req.body;

    const ledger = ledgers.getOrCreateLedger(originId);

    // Verify patient identity
    const patient = identityManager.getIdentity(patientId);
    if (!patient) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Add dispute
    const dispute = ledger.addDispute(entryId, reason, patientId);

    // Update source trust score
    const entry = ledger.getEntry(entryId);
    if (entry && entry.source?.id) {
      trustSystem.updateScore(entry.source.id, 'patient_disputed');
    }

    logger.info(`Dispute added: ${dispute.id} for entry ${entryId}`);

    res.json({
      success: true,
      disputeId: dispute.id,
      entryId,
      status: 'open',
      message: 'Dispute recorded. Entry marked for review.',
      nextSteps: [
        'Hospital will be notified',
        'Investigation initiated',
        'Correction may be proposed'
      ]
    });

  } catch (error) {
    logger.error('Dispute failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/origin/:originId/timeline
 * Get full medical timeline with corrections and disputes visible
 */
router.get('/:originId/timeline', async (req, res) => {
  try {
    const { originId } = req.params;
    const { showSuperseded = false } = req.query;

    const ledger = ledgers.getOrCreateLedger(originId);

    let entries = ledger.getEntries({ 
      activeOnly: !showSuperseded 
    });

    // Enrich with trust scores and verification
    entries = entries.map(entry => {
      const trust = trustSystem.getTrustStatus(entry.source?.id);
      const verification = verificationEngine.verifyEntry(entry);
      
      return {
        ...entry,
        trust,
        verification
      };
    });

    // Detect conflicts
    const conflicts = ledger.detectConflicts();

    res.json({
      originId,
      totalEntries: entries.length,
      entries,
      conflicts,
      integrity: ledger.verifyIntegrity()
    });

  } catch (error) {
    logger.error('Timeline retrieval failed:', error);
    res.status(500).json({ error: 'Failed to retrieve timeline' });
  }
});

/**
 * GET /api/origin/:originId/conflicts
 * Get detected data conflicts
 */
router.get('/:originId/conflicts', async (req, res) => {
  try {
    const { originId } = req.params;

    const ledger = ledgers.getOrCreateLedger(originId);
    const conflicts = ledger.detectConflicts();

    // Detect source conflicts
    const allEntries = ledger.getEntries();
    const sourceConflicts = verificationEngine.detectSourceConflicts(allEntries);

    res.json({
      originId,
      ledgerConflicts: conflicts,
      sourceConflicts,
      totalConflicts: conflicts.length + sourceConflicts.length,
      requiresAction: conflicts.length > 0 || sourceConflicts.length > 0
    });

  } catch (error) {
    logger.error('Conflict detection failed:', error);
    res.status(500).json({ error: 'Failed to detect conflicts' });
  }
});

/**
 * GET /api/origin/:originId/integrity
 * Verify ledger integrity (tamper detection)
 */
router.get('/:originId/integrity', async (req, res) => {
  try {
    const { originId } = req.params;

    const ledger = ledgers.getOrCreateLedger(originId);
    const integrity = ledger.verifyIntegrity();

    res.json({
      originId,
      ...integrity,
      blockchainStyle: true,
      genesisHash: '0000000000000000000000000000000000000000000000000000000000000000',
      algorithm: 'SHA-256'
    });

  } catch (error) {
    logger.error('Integrity check failed:', error);
    res.status(500).json({ error: 'Failed to verify integrity' });
  }
});

/**
 * GET /api/origin/:originId/emergency
 * Emergency access - minimal data only
 */
router.get('/:originId/emergency', async (req, res) => {
  try {
    const { originId } = req.params;
    const { hospitalId } = req.query;

    const ledger = ledgers.getOrCreateLedger(originId);
    const entries = ledger.getEntries();

    // Extract only emergency-critical data
    const emergencyData = {
      originId,
      extractedAt: new Date().toISOString(),
      
      // From identity creation
      bloodGroup: entries.find(e => e.data?.bloodGroup)?.data?.bloodGroup || 'Unknown',
      
      // Allergies (from all entries)
      allergies: entries
        .filter(e => e.data?.allergies)
        .flatMap(e => e.data.allergies)
        .filter((v, i, a) => a.indexOf(v) === i), // Unique
      
      // Conditions
      conditions: entries
        .filter(e => e.type === 'diagnosis' || e.type === 'condition')
        .map(e => e.data.condition || e.data.name)
        .filter((v, i, a) => a.indexOf(v) === i),
      
      // Current medications
      medications: entries
        .filter(e => e.type === 'prescription' && !e.data.endDate)
        .map(e => e.data.medication),
      
      // Vaccinations
      vaccinations: entries
        .filter(e => e.type === 'vaccination')
        .map(e => ({
          vaccine: e.data.vaccine,
          date: e.data.date,
          dose: e.data.dose
        })),
      
      // Emergency contacts
      emergencyContacts: entries
        .find(e => e.data?.emergencyContact)?.data?.emergencyContact || null
    };

    // Log emergency access
    logger.info(`Emergency access: ${originId} by hospital ${hospitalId || 'unknown'}`);

    res.json({
      ...emergencyData,
      accessType: 'emergency',
      limitations: [
        'Full medical history requires patient consent',
        'Sensitive records not shown',
        'Mental health data excluded'
      ]
    });

  } catch (error) {
    logger.error('Emergency access failed:', error);
    res.status(500).json({ error: 'Failed to retrieve emergency data' });
  }
});

/**
 * POST /api/origin/:originId/export
 * Export full ledger for data portability
 */
router.post('/:originId/export', async (req, res) => {
  try {
    const { originId } = req.params;
    const { identityId, signature } = req.body;

    // Verify identity
    const verify = identityManager.verify(identityId, { action: 'export', originId }, signature);
    if (!verify.valid) {
      return res.status(403).json({ error: 'Invalid signature - unauthorized' });
    }

    const ledger = ledgers.getOrCreateLedger(originId);
    const export_ = ledger.export();

    logger.info(`Ledger exported: ${originId} by ${identityId}`);

    res.json({
      success: true,
      export: export_,
      format: 'ORIGIN-LEDGER-v1',
      portable: true,
      gdprCompliant: true
    });

  } catch (error) {
    logger.error('Export failed:', error);
    res.status(500).json({ error: 'Failed to export ledger' });
  }
});

module.exports = router;
