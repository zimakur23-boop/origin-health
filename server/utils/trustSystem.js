/**
 * ORIGIN Multi-Source Verification & Trust System
 * Trust scores per source, conflict detection, source reliability tracking
 */

const { logger } = require('./logger');

// Trust tiers
const TRUST_TIERS = {
  VERIFIED_HOSPITAL: { score: 95, label: 'Verified Hospital' },
  REGISTERED_CLINIC: { score: 80, label: 'Registered Clinic' },
  ACCREDITED_LAB: { score: 85, label: 'Accredited Lab' },
  CERTIFIED_DOCTOR: { score: 75, label: 'Certified Doctor' },
  REGISTERED_PROVIDER: { score: 60, label: 'Registered Provider' },
  PATIENT_SELF: { score: 50, label: 'Patient Self-Report' },
  UNVERIFIED: { score: 20, label: 'Unverified Source' }
};

// Source types
const SOURCE_TYPES = {
  HOSPITAL: 'hospital',
  CLINIC: 'clinic',
  LAB: 'lab',
  PHARMACY: 'pharmacy',
  DOCTOR: 'doctor',
  PATIENT: 'patient',
  DEVICE: 'device',
  INSURANCE: 'insurance'
};

/**
 * Trust Scoring System for Medical Sources
 */
class TrustScoringSystem {
  constructor() {
    this.sources = new Map();
    this.trustHistory = new Map();
  }

  /**
   * Register a new medical source
   */
  registerSource(sourceData) {
    const source = {
      id: sourceData.id,
      type: sourceData.type,
      name: sourceData.name,
      country: sourceData.country,
      licenseNumber: sourceData.licenseNumber,
      registrationDate: sourceData.registrationDate || new Date().toISOString(),
      
      // Trust metrics
      baseScore: this.calculateBaseScore(sourceData),
      currentScore: this.calculateBaseScore(sourceData),
      
      // Verification status
      verification: {
        status: sourceData.verified ? 'verified' : 'pending',
        verifiedAt: sourceData.verifiedAt || null,
        verifiedBy: sourceData.verifiedBy || null,
        documents: sourceData.documents || []
      },
      
      // Performance metrics
      metrics: {
        totalEntries: 0,
        disputedEntries: 0,
        correctedEntries: 0,
        patientConfirmations: 0,
        patientDisputes: 0,
        averageResponseTime: null,
        lastActivity: null
      },
      
      // History
      scoreHistory: [],
      violations: [],
      badges: []
    };

    this.sources.set(source.id, source);
    
    logger.info(`Source registered: ${source.name} (${source.id}) with score ${source.currentScore}`);
    
    return source;
  }

  /**
   * Calculate base trust score from source type and verification
   */
  calculateBaseScore(sourceData) {
    let score = TRUST_TIERS.UNVERIFIED.score;

    // Type-based scoring
    switch (sourceData.type) {
      case SOURCE_TYPES.HOSPITAL:
        score = sourceData.verified 
          ? TRUST_TIERS.VERIFIED_HOSPITAL.score 
          : TRUST_TIERS.REGISTERED_CLINIC.score;
        break;
      case SOURCE_TYPES.CLINIC:
        score = sourceData.verified 
          ? TRUST_TIERS.REGISTERED_CLINIC.score 
          : 50;
        break;
      case SOURCE_TYPES.LAB:
        score = sourceData.accredited 
          ? TRUST_TIERS.ACCREDITED_LAB.score 
          : 60;
        break;
      case SOURCE_TYPES.DOCTOR:
        score = sourceData.licenseVerified 
          ? TRUST_TIERS.CERTIFIED_DOCTOR.score 
          : 40;
        break;
      case SOURCE_TYPES.PATIENT:
        score = TRUST_TIERS.PATIENT_SELF.score;
        break;
    }

    // Adjust for history
    if (sourceData.yearsInOperation) {
      score += Math.min(sourceData.yearsInOperation * 2, 10); // +2 per year, max +10
    }

    // Cap at 100
    return Math.min(score, 100);
  }

  /**
   * Update trust score based on entry outcomes
   */
  updateScore(sourceId, outcome) {
    const source = this.sources.get(sourceId);
    if (!source) {
      logger.warn(`Cannot update score: source ${sourceId} not found`);
      return null;
    }

    let scoreChange = 0;

    switch (outcome) {
      case 'patient_confirmed':
        scoreChange = +2;
        source.metrics.patientConfirmations++;
        break;
      case 'patient_disputed':
        scoreChange = -5;
        source.metrics.patientDisputes++;
        break;
      case 'entry_corrected':
        scoreChange = -3;
        source.metrics.correctedEntries++;
        break;
      case 'entry_disputed_resolved':
        scoreChange = -2; // Less severe than patient-initiated dispute
        break;
      case 'quick_response':
        scoreChange = +1;
        break;
      case 'violation_falsification':
        scoreChange = -30;
        source.violations.push({
          type: 'falsification',
          date: new Date().toISOString(),
          severity: 'critical'
        });
        break;
      case 'violation_delay':
        scoreChange = -2;
        source.violations.push({
          type: 'delay',
          date: new Date().toISOString(),
          severity: 'minor'
        });
        break;
    }

    // Apply change
    const oldScore = source.currentScore;
    source.currentScore = Math.max(0, Math.min(100, source.currentScore + scoreChange));
    
    // Record history
    source.scoreHistory.push({
      date: new Date().toISOString(),
      oldScore,
      newScore: source.currentScore,
      change: scoreChange,
      reason: outcome
    });

    // Keep only last 100 history entries
    if (source.scoreHistory.length > 100) {
      source.scoreHistory.shift();
    }

    source.metrics.lastActivity = new Date().toISOString();
    source.metrics.totalEntries++;

    logger.info(`Trust score updated: ${sourceId} | ${oldScore} → ${source.currentScore} (${outcome})`);

    return {
      sourceId,
      oldScore,
      newScore: source.currentScore,
      change: scoreChange
    };
  }

  /**
   * Get trust status for a source
   */
  getTrustStatus(sourceId) {
    const source = this.sources.get(sourceId);
    if (!source) {
      return {
        sourceId,
        known: false,
        score: TRUST_TIERS.UNVERIFIED.score,
        tier: TRUST_TIERS.UNVERIFIED,
        risk: 'unknown'
      };
    }

    const tier = this.getTierForScore(source.currentScore);
    const risk = this.calculateRiskLevel(source);

    return {
      sourceId,
      known: true,
      name: source.name,
      type: source.type,
      score: source.currentScore,
      baseScore: source.baseScore,
      tier,
      risk,
      verification: source.verification,
      metrics: source.metrics,
      violations: source.violations,
      badges: source.badges,
      history: source.scoreHistory.slice(-10) // Last 10 changes
    };
  }

  /**
   * Get tier label for score
   */
  getTierForScore(score) {
    if (score >= 90) return TRUST_TIERS.VERIFIED_HOSPITAL;
    if (score >= 80) return TRUST_TIERS.ACCREDITED_LAB;
    if (score >= 70) return TRUST_TIERS.CERTIFIED_DOCTOR;
    if (score >= 60) return TRUST_TIERS.REGISTERED_PROVIDER;
    if (score >= 40) return TRUST_TIERS.PATIENT_SELF;
    return TRUST_TIERS.UNVERIFIED;
  }

  /**
   * Calculate risk level for source
   */
  calculateRiskLevel(source) {
    let riskScore = 0;

    // Score-based risk
    if (source.currentScore < 30) riskScore += 50;
    else if (source.currentScore < 50) riskScore += 30;
    else if (source.currentScore < 70) riskScore += 10;

    // Recent violations
    const recentViolations = source.violations.filter(v => {
      const daysSince = (Date.now() - new Date(v.date)) / (1000 * 60 * 60 * 24);
      return daysSince <= 30;
    });
    riskScore += recentViolations.length * 10;

    // Critical violations
    const criticalViolations = source.violations.filter(v => v.severity === 'critical');
    riskScore += criticalViolations.length * 20;

    // High dispute rate
    const disputeRate = source.metrics.totalEntries > 0 
      ? source.metrics.patientDisputes / source.metrics.totalEntries 
      : 0;
    if (disputeRate > 0.1) riskScore += 20;

    // Determine risk level
    if (riskScore >= 60) return { level: 'high', score: riskScore };
    if (riskScore >= 30) return { level: 'medium', score: riskScore };
    return { level: 'low', score: riskScore };
  }

  /**
   * Get all sources for a country
   */
  getSourcesByCountry(country, options = {}) {
    const sources = [];
    
    for (const source of this.sources.values()) {
      if (source.country === country) {
        if (options.verifiedOnly && !source.verification.verified) {
          continue;
        }
        if (options.minScore && source.currentScore < options.minScore) {
          continue;
        }
        sources.push(this.getTrustStatus(source.id));
      }
    }

    // Sort by score
    sources.sort((a, b) => b.score - a.score);
    return sources;
  }

  /**
   * Award badge to source
   */
  awardBadge(sourceId, badge) {
    const source = this.sources.get(sourceId);
    if (!source) return null;

    const validBadges = [
      'verified_hospital',
      'excellent_response',
      'zero_disputes',
      'patient_choice',
      'government_partner',
      'teaching_hospital'
    ];

    if (!validBadges.includes(badge)) {
      return { error: 'Invalid badge type' };
    }

    if (!source.badges.includes(badge)) {
      source.badges.push(badge);
      
      // Badge score bonus
      if (badge === 'zero_disputes') {
        source.currentScore = Math.min(100, source.currentScore + 5);
      }
    }

    return { success: true, badge, sourceId };
  }
}

/**
 * Multi-Source Verification Engine
 * Verifies medical data across multiple sources
 */
class VerificationEngine {
  constructor(trustSystem) {
    this.trustSystem = trustSystem;
  }

  /**
   * Verify a medical entry
   * Returns confidence score and verification status
   */
  verifyEntry(entry) {
    const sourceStatus = this.trustSystem.getTrustStatus(entry.source?.id);
    const verifications = [];

    // 1. Source trust check
    verifications.push({
      type: 'source_trust',
      passed: sourceStatus.score >= 50,
      score: sourceStatus.score,
      details: sourceStatus
    });

    // 2. Digital signature verification
    if (entry.signature) {
      const signatureValid = this.verifySignature(entry);
      verifications.push({
        type: 'digital_signature',
        passed: signatureValid,
        score: signatureValid ? 20 : 0,
        details: { algorithm: 'RS256' }
      });
    }

    // 3. Cross-reference check
    const crossRef = this.checkCrossReferences(entry);
    verifications.push({
      type: 'cross_reference',
      passed: crossRef.consistent,
      score: crossRef.consistencyScore,
      details: crossRef
    });

    // 4. Temporal consistency
    const temporal = this.checkTemporalConsistency(entry);
    verifications.push({
      type: 'temporal',
      passed: temporal.valid,
      score: temporal.score,
      details: temporal
    });

    // Calculate overall confidence
    const totalScore = verifications.reduce((sum, v) => sum + v.score, 0);
    const maxPossible = 100 + 20 + 30 + 20; // source + sig + cross-ref + temporal
    const confidence = Math.round((totalScore / maxPossible) * 100);

    return {
      entryId: entry.id,
      verifications,
      confidence,
      status: confidence >= 80 ? 'high_confidence' : 
              confidence >= 50 ? 'medium_confidence' : 
              'low_confidence',
      recommendation: confidence < 50 ? 'request_additional_verification' : 'accept'
    };
  }

  /**
   * Verify digital signature
   */
  verifySignature(entry) {
    // In production: Use actual crypto verification
    // For demo: simulate based on signature presence
    return entry.signature && entry.signature.length > 50;
  }

  /**
   * Check cross-references with other entries
   */
  checkCrossReferences(entry) {
    // Look for related entries (same condition, doctor, timeframe)
    const related = []; // Would query ledger
    
    return {
      consistent: true, // Simplified for demo
      consistencyScore: 25,
      relatedEntries: related.length,
      conflicts: []
    };
  }

  /**
   * Check temporal consistency
   */
  checkTemporalConsistency(entry) {
    const entryDate = new Date(entry.timestamp);
    const now = new Date();
    
    // Check if date is in future
    if (entryDate > now) {
      return { valid: false, score: 0, reason: 'future_date' };
    }

    // Check if too old (before birth)
    // Would need patient DOB

    // Check for reasonable timestamp
    const hoursAgo = (now - entryDate) / (1000 * 60 * 60);
    if (hoursAgo < 0) {
      return { valid: false, score: 0, reason: 'future_timestamp' };
    }

    return { valid: true, score: 15, hoursAgo };
  }

  /**
   * Detect conflicts between sources
   */
  detectSourceConflicts(entries) {
    const conflicts = [];
    const byCondition = new Map();

    // Group by condition
    for (const entry of entries) {
      const condition = entry.data?.condition || entry.data?.name;
      if (!condition) continue;

      if (!byCondition.has(condition)) {
        byCondition.set(condition, []);
      }
      byCondition.get(condition).push(entry);
    }

    // Find conflicts
    for (const [condition, conditionEntries] of byCondition) {
      if (conditionEntries.length < 2) continue;

      const diagnoses = conditionEntries.map(e => ({
        id: e.id,
        diagnosis: e.data.diagnosis || e.data.result,
        source: e.source,
        trustScore: this.trustSystem.getTrustStatus(e.source?.id).score,
        timestamp: e.timestamp
      }));

      const uniqueDiagnoses = [...new Set(diagnoses.map(d => d.diagnosis))];
      
      if (uniqueDiagnoses.length > 1) {
        // Sort by trust score
        diagnoses.sort((a, b) => b.trustScore - a.trustScore);

        conflicts.push({
          condition,
          type: 'diagnostic_disagreement',
          severity: 'high',
          diagnoses,
          recommended: diagnoses[0], // Highest trust
          requiresResolution: true
        });
      }
    }

    return conflicts;
  }
}

module.exports = {
  TrustScoringSystem,
  VerificationEngine,
  TRUST_TIERS,
  SOURCE_TYPES
};
