/**
 * ORIGIN Habit Engine
 * Drives recurring engagement through medication tracking, health snapshots, and family responsibility
 * Makes ORIGIN useful even when user is healthy (dormant app prevention)
 */

const db = require('../database/connection');
const { logger } = require('../utils/logger');

class HabitService {
  constructor() {
    this.reminderIntervals = {
      medication: 'daily',
      snapshot: 'quarterly',
      checkup: 'yearly',
      vitals: 'monthly'
    };
  }

  // ============================================
  // MEDICATION MANAGEMENT
  // ============================================

  /**
   * Add medication to user's regimen
   */
  async addMedication(userId, medicationData) {
    try {
      const {
        name,
        dosage,
        frequency,
        times,           // Array of times: ["08:00", "20:00"]
        startDate,
        endDate,
        prescribedBy,
        purpose,
        sideEffects,
        remindersEnabled = true
      } = medicationData;

      const result = await db.query(`
        INSERT INTO medications (
          user_id, name, dosage, frequency, times,
          start_date, end_date, prescribed_by, purpose,
          side_effects, reminders_enabled, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
        RETURNING id
      `, [
        userId, name, dosage, frequency, JSON.stringify(times || []),
        startDate, endDate, prescribedBy, purpose,
        sideEffects ? JSON.stringify(sideEffects) : null,
        remindersEnabled, 'active'
      ]);

      const medicationId = result.rows[0].id;

      // Create initial adherence tracking
      await db.query(`
        INSERT INTO medication_adherence (
          medication_id, user_id, date, status, created_at
        ) VALUES ($1, $2, CURRENT_DATE, 'pending', NOW())
      `, [medicationId, userId]);

      logger.info(`Medication added: ${name} for user ${userId}`);

      return {
        success: true,
        medicationId,
        name,
        reminderCount: (times || []).length,
        message: 'Medication added with reminders'
      };

    } catch (error) {
      logger.error('Add medication failed:', error);
      throw error;
    }
  }

  /**
   * Record medication taken
   */
  async recordMedicationTaken(userId, medicationId, takenData) {
    try {
      const { takenAt, notes } = takenData;

      const result = await db.query(`
        INSERT INTO medication_logs (
          medication_id, user_id, taken_at, notes, created_at
        ) VALUES ($1, $2, $3, $4, NOW())
        RETURNING id
      `, [medicationId, userId, takenAt || new Date().toISOString(), notes]);

      // Update adherence for today
      await db.query(`
        INSERT INTO medication_adherence (
          medication_id, user_id, date, status, log_id
        ) VALUES ($1, $2, CURRENT_DATE, 'taken', $3)
        ON CONFLICT (medication_id, user_id, date) DO UPDATE
        SET status = 'taken', log_id = $3, updated_at = NOW()
      `, [medicationId, userId, result.rows[0].id]);

      logger.info(`Medication recorded: ${medicationId} taken by ${userId}`);

      return {
        success: true,
        logId: result.rows[0].id,
        status: 'taken',
        streak: await this.getMedicationStreak(userId, medicationId)
      };

    } catch (error) {
      logger.error('Record medication failed:', error);
      throw error;
    }
  }

  /**
   * Get medication streak
   */
  async getMedicationStreak(userId, medicationId) {
    try {
      const result = await db.query(`
        WITH consecutive_days AS (
          SELECT 
            date,
            status,
            date - ROW_NUMBER() OVER (ORDER BY date) as grp
          FROM medication_adherence
          WHERE medication_id = $1
          AND user_id = $2
          AND status = 'taken'
          ORDER BY date DESC
        )
        SELECT COUNT(*) as streak
        FROM consecutive_days
        WHERE grp = (SELECT grp FROM consecutive_days LIMIT 1)
      `, [medicationId, userId]);

      return parseInt(result.rows[0]?.streak || 0);

    } catch (error) {
      logger.error('Get streak failed:', error);
      return 0;
    }
  }

  /**
   * Get today's medication schedule
   */
  async getTodayMedications(userId) {
    try {
      const result = await db.query(`
        SELECT 
          m.id, m.name, m.dosage, m.times, m.purpose,
          m.prescribed_by, m.reminders_enabled,
          ma.status as today_status,
          ma.taken_at
        FROM medications m
        LEFT JOIN medication_adherence ma 
          ON ma.medication_id = m.id 
          AND ma.user_id = m.user_id
          AND ma.date = CURRENT_DATE
        WHERE m.user_id = $1
        AND m.status = 'active'
        AND (m.end_date IS NULL OR m.end_date >= CURRENT_DATE)
      `, [userId]);

      const medications = result.rows.map(row => ({
        id: row.id,
        name: row.name,
        dosage: row.dosage,
        times: row.times,
        purpose: row.purpose,
        prescribedBy: row.prescribed_by,
        remindersEnabled: row.reminders_enabled,
        todayStatus: row.today_status || 'pending',
        takenAt: row.taken_at
      }));

      // Calculate completion rate
      const totalDoses = medications.reduce((sum, m) => sum + (m.times?.length || 1), 0);
      const takenDoses = medications.filter(m => m.todayStatus === 'taken').length;
      const completionRate = totalDoses > 0 ? (takenDoses / totalDoses) * 100 : 0;

      return {
        medications,
        totalDoses,
        takenDoses,
        completionRate: Math.round(completionRate),
        allTaken: completionRate === 100 && totalDoses > 0
      };

    } catch (error) {
      logger.error('Get today medications failed:', error);
      throw error;
    }
  }

  /**
   * Get medication adherence history
   */
  async getAdherenceHistory(userId, options = {}) {
    try {
      const { days = 30 } = options;

      const result = await db.query(`
        SELECT 
          m.name,
          COUNT(CASE WHEN ma.status = 'taken' THEN 1 END) as taken_count,
          COUNT(CASE WHEN ma.status = 'missed' THEN 1 END) as missed_count,
          COUNT(*) as total_expected,
          ROUND(
            COUNT(CASE WHEN ma.status = 'taken' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)
          , 1) as adherence_rate
        FROM medications m
        LEFT JOIN medication_adherence ma 
          ON ma.medication_id = m.id
          AND ma.date >= CURRENT_DATE - INTERVAL '${days} days'
        WHERE m.user_id = $1
        AND m.status = 'active'
        GROUP BY m.id, m.name
      `, [userId]);

      const overallResult = await db.query(`
        SELECT 
          COUNT(CASE WHEN status = 'taken' THEN 1 END) as total_taken,
          COUNT(*) as total_expected,
          ROUND(
            COUNT(CASE WHEN status = 'taken' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)
          , 1) as overall_adherence
        FROM medication_adherence
        WHERE user_id = $1
        AND date >= CURRENT_DATE - INTERVAL '${days} days'
      `, [userId]);

      return {
        period: `${days} days`,
        overall: {
          taken: parseInt(overallResult.rows[0]?.total_taken || 0),
          expected: parseInt(overallResult.rows[0]?.total_expected || 0),
          adherenceRate: parseFloat(overallResult.rows[0]?.overall_adherence || 0)
        },
        byMedication: result.rows
      };

    } catch (error) {
      logger.error('Get adherence history failed:', error);
      throw error;
    }
  }

  // ============================================
  // HEALTH SNAPSHOTS (ANNUAL UPDATE PROMPTS)
  // ============================================

  /**
   * Create health snapshot prompt
   */
  async createSnapshotPrompt(userId, promptType = 'quarterly') {
    try {
      // Check if user has pending snapshot
      const existingResult = await db.query(`
        SELECT id FROM health_snapshots
        WHERE user_id = $1
        AND status = 'pending'
        AND created_at > NOW() - INTERVAL '7 days'
      `, [userId]);

      if (existingResult.rows.length > 0) {
        return { created: false, reason: 'pending_snapshot_exists' };
      }

      // Get last snapshot date
      const lastResult = await db.query(`
        SELECT created_at FROM health_snapshots
        WHERE user_id = $1 AND status = 'completed'
        ORDER BY created_at DESC
        LIMIT 1
      `, [userId]);

      const lastSnapshot = lastResult.rows[0]?.created_at;
      const daysSinceLast = lastSnapshot 
        ? Math.floor((new Date() - new Date(lastSnapshot)) / (1000 * 60 * 60 * 24))
        : 365;

      // Determine what to ask based on time passed
      let snapshotData = {
        type: promptType,
        sections: []
      };

      if (daysSinceLast >= 90 || !lastSnapshot) {
        snapshotData.sections.push('vitals');
        snapshotData.sections.push('medications');
      }

      if (daysSinceLast >= 180) {
        snapshotData.sections.push('conditions');
        snapshotData.sections.push('allergies');
      }

      if (daysSinceLast >= 365) {
        snapshotData.sections.push('full_review');
      }

      // Create prompt
      const result = await db.query(`
        INSERT INTO health_snapshots (
          user_id, snapshot_type, sections, status, due_date, created_at
        ) VALUES ($1, $2, $3, $4, NOW() + INTERVAL '7 days', NOW())
        RETURNING id
      `, [userId, promptType, JSON.stringify(snapshotData.sections), 'pending']);

      logger.info(`Snapshot prompt created: ${result.rows[0].id} for user ${userId}`);

      return {
        created: true,
        snapshotId: result.rows[0].id,
        type: promptType,
        sections: snapshotData.sections,
        daysSinceLastSnapshot: daysSinceLast,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        message: 'Health snapshot update requested'
      };

    } catch (error) {
      logger.error('Create snapshot prompt failed:', error);
      throw error;
    }
  }

  /**
   * Complete health snapshot
   */
  async completeSnapshot(userId, snapshotId, snapshotData) {
    try {
      const {
        weight,
        height,
        bloodPressure,
        heartRate,
        updatedConditions,
        updatedAllergies,
        updatedMedications,
        notes
      } = snapshotData;

      // Update snapshot
      await db.query(`
        UPDATE health_snapshots
        SET 
          status = 'completed',
          completed_at = NOW(),
          data = $1
        WHERE id = $2 AND user_id = $3
      `, [JSON.stringify({
        weight, height, bloodPressure, heartRate,
        updatedConditions, updatedAllergies, updatedMedications, notes
      }), snapshotId, userId]);

      // Log as medical record
      await db.query(`
        INSERT INTO medical_records (
          user_id, record_type, encrypted_data, encrypted_key, data_hash,
          sequence_number, previous_hash, integrity_hash, status, record_date, created_at
        ) SELECT 
          $1, 'health_snapshot', $2, $3, $4,
          COALESCE(MAX(sequence_number), 0) + 1,
          COALESCE((SELECT integrity_hash FROM medical_records WHERE user_id = $1 ORDER BY sequence_number DESC LIMIT 1), '0'),
          $5,
          'active', CURRENT_DATE, NOW()
        FROM medical_records WHERE user_id = $1
      `, [
        userId,
        JSON.stringify({ type: 'health_snapshot', snapshotId, updatedAt: new Date().toISOString() }),
        'snapshot-key',
        require('crypto').createHash('sha256').update(JSON.stringify(snapshotData)).digest('hex'),
        'snapshot-hash'
      ]);

      // Update user profile with latest vitals
      if (weight || height || bloodPressure) {
        await db.query(`
          UPDATE users
          SET 
            last_vitals = $1,
            updated_at = NOW()
          WHERE id = $2
        `, [JSON.stringify({ weight, height, bloodPressure, updatedAt: new Date().toISOString() }), userId]);
      }

      logger.info(`Snapshot completed: ${snapshotId} for user ${userId}`);

      return {
        success: true,
        snapshotId,
        updatedFields: [
          weight && 'weight',
          height && 'height',
          bloodPressure && 'bloodPressure',
          updatedConditions && 'conditions',
          updatedAllergies && 'allergies',
          updatedMedications && 'medications'
        ].filter(Boolean)
      };

    } catch (error) {
      logger.error('Complete snapshot failed:', error);
      throw error;
    }
  }

  /**
   * Get user's snapshot history
   */
  async getSnapshotHistory(userId) {
    try {
      const result = await db.query(`
        SELECT 
          id, snapshot_type, status, due_date, completed_at,
          data
        FROM health_snapshots
        WHERE user_id = $1
        ORDER BY created_at DESC
      `, [userId]);

      return result.rows.map(row => ({
        id: row.id,
        type: row.snapshot_type,
        status: row.status,
        dueDate: row.due_date,
        completedAt: row.completed_at,
        data: row.data
      }));

    } catch (error) {
      logger.error('Get snapshot history failed:', error);
      throw error;
    }
  }

  // ============================================
  // ENGAGEMENT DASHBOARD
  // ============================================

  /**
   * Get user's engagement dashboard
   * Shows what's due, what's complete, what's needed
   */
  async getEngagementDashboard(userId) {
    try {
      // Get today's medications
      const medications = await this.getTodayMedications(userId);

      // Get pending snapshots
      const snapshotsResult = await db.query(`
        SELECT id, snapshot_type, due_date
        FROM health_snapshots
        WHERE user_id = $1
        AND status = 'pending'
        ORDER BY due_date ASC
      `, [userId]);

      // Get last activity
      const activityResult = await db.query(`
        SELECT 
          MAX(created_at) as last_login,
          MAX(taken_at) as last_medication
        FROM (
          SELECT created_at, NULL as taken_at FROM access_logs 
          WHERE target_user_id = $1 AND action = 'login'
          UNION ALL
          SELECT NULL, taken_at FROM medication_logs WHERE user_id = $1
        ) combined
      `, [userId]);

      // Get family dependents (if any)
      const dependentsResult = await db.query(`
        SELECT 
          u.id, u.origin_id, u.first_name, u.last_name,
          fl.relationship
        FROM family_links fl
        JOIN users u ON fl.owner_user_id = u.id
        WHERE fl.member_user_id = $1
        AND fl.status = 'active'
      `, [userId]);

      // Calculate health score
      const healthScore = await this.calculateHealthScore(userId, medications);

      return {
        medications: {
          today: medications,
          adherenceRate: medications.completionRate,
          actionNeeded: medications.completionRate < 100 && medications.totalDoses > 0
        },
        snapshots: {
          pending: snapshotsResult.rows,
          count: snapshotsResult.rows.length,
          actionNeeded: snapshotsResult.rows.length > 0
        },
        engagement: {
          lastActivity: activityResult.rows[0]?.last_login,
          lastMedication: activityResult.rows[0]?.last_medication,
          daysSinceLastActivity: this.daysSince(activityResult.rows[0]?.last_login)
        },
        family: {
          dependents: dependentsResult.rows,
          isCaregiver: dependentsResult.rows.length > 0
        },
        healthScore: {
          score: healthScore.score,
          level: healthScore.level,
          factors: healthScore.factors
        },
        actionItems: [
          ...(medications.completionRate < 100 ? [{ type: 'medication', priority: 'high' }] : []),
          ...(snapshotsResult.rows.length > 0 ? [{ type: 'snapshot', priority: 'medium' }] : []),
          ...(dependentsResult.rows.length > 0 ? [{ type: 'family', priority: 'low' }] : [])
        ]
      };

    } catch (error) {
      logger.error('Get engagement dashboard failed:', error);
      throw error;
    }
  }

  /**
   * Calculate user's health engagement score
   */
  async calculateHealthScore(userId, medicationsData = null) {
    try {
      const medications = medicationsData || await this.getTodayMedications(userId);
      
      // Get adherence (last 30 days)
      const adherenceResult = await db.query(`
        SELECT 
          COUNT(CASE WHEN status = 'taken' THEN 1 END) as taken,
          COUNT(*) as total
        FROM medication_adherence
        WHERE user_id = $1
        AND date >= CURRENT_DATE - INTERVAL '30 days'
      `, [userId]);

      const adherence = adherenceResult.rows[0];
      const adherenceRate = adherence.total > 0 ? (adherence.taken / adherence.total) * 100 : 0;

      // Get record completeness
      const recordsResult = await db.query(`
        SELECT 
          COUNT(CASE WHEN verification_status = 'verified' THEN 1 END) as verified,
          COUNT(*) as total
        FROM medical_records
        WHERE user_id = $1
        AND status = 'active'
      `, [userId]);

      const records = recordsResult.rows[0];
      const verificationRate = records.total > 0 ? (records.verified / records.total) * 100 : 0;

      // Get snapshot recency
      const snapshotResult = await db.query(`
        SELECT MAX(completed_at) as last_snapshot
        FROM health_snapshots
        WHERE user_id = $1
        AND status = 'completed'
      `, [userId]);

      const lastSnapshot = snapshotResult.rows[0]?.last_snapshot;
      const daysSinceSnapshot = lastSnapshot 
        ? Math.floor((new Date() - new Date(lastSnapshot)) / (1000 * 60 * 60 * 24))
        : 365;

      // Calculate score components
      const factors = {
        medicationAdherence: {
          score: Math.round(adherenceRate),
          weight: 30,
          contribution: Math.round(adherenceRate * 0.3)
        },
        recordVerification: {
          score: Math.round(verificationRate),
          weight: 25,
          contribution: Math.round(verificationRate * 0.25)
        },
        dataFreshness: {
          score: Math.max(0, 100 - (daysSinceSnapshot / 3.65)), // Decay over year
          weight: 25,
          contribution: Math.round(Math.max(0, 100 - (daysSinceSnapshot / 3.65)) * 0.25)
        },
        profileCompleteness: {
          score: 80, // Placeholder - would check actual profile data
          weight: 20,
          contribution: 16
        }
      };

      const totalScore = Object.values(factors).reduce((sum, f) => sum + f.contribution, 0);

      let level;
      if (totalScore >= 80) level = 'excellent';
      else if (totalScore >= 60) level = 'good';
      else if (totalScore >= 40) level = 'fair';
      else level = 'needs_attention';

      return {
        score: Math.round(totalScore),
        level,
        factors,
        suggestions: this.getHealthScoreSuggestions(factors, level)
      };

    } catch (error) {
      logger.error('Calculate health score failed:', error);
      return { score: 0, level: 'unknown', factors: {} };
    }
  }

  getHealthScoreSuggestions(factors, level) {
    const suggestions = [];

    if (factors.medicationAdherence?.score < 80) {
      suggestions.push('Set up medication reminders to improve adherence');
    }

    if (factors.recordVerification?.score < 60) {
      suggestions.push('Request verification for unverified records from your doctors');
    }

    if (factors.dataFreshness?.score < 70) {
      suggestions.push('Complete your health snapshot to keep information current');
    }

    if (level === 'needs_attention') {
      suggestions.push('Consider linking your family members for shared health management');
    }

    return suggestions;
  }

  daysSince(dateString) {
    if (!dateString) return 365;
    return Math.floor((new Date() - new Date(dateString)) / (1000 * 60 * 60 * 24));
  }

  // ============================================
  // FAMILY ENGAGEMENT
  // ============================================

  /**
   * Get family care dashboard
   * Shows dependents' health status
   */
  async getFamilyCareDashboard(caregiverUserId) {
    try {
      // Get family members this user cares for
      const familyResult = await db.query(`
        SELECT 
          u.id, u.origin_id, u.first_name, u.last_name,
          fl.relationship, fl.permissions,
          fl.member_user_id = $1 as is_caregiver
        FROM family_links fl
        JOIN users u ON fl.owner_user_id = u.id
        WHERE fl.member_user_id = $1
        AND fl.status = 'active'
      `, [caregiverUserId]);

      const dependents = [];

      for (const member of familyResult.rows) {
        // Get their medication status
        const meds = await this.getTodayMedications(member.id);

        // Get their recent activity
        const activityResult = await db.query(`
          SELECT MAX(created_at) as last_activity
          FROM access_logs
          WHERE target_user_id = $1
          AND created_at > NOW() - INTERVAL '7 days'
        `, [member.id]);

        // Get pending snapshots
        const pendingResult = await db.query(`
          SELECT COUNT(*) as count
          FROM health_snapshots
          WHERE user_id = $1
          AND status = 'pending'
        `, [member.id]);

        dependents.push({
          id: member.id,
          originId: member.origin_id,
          name: `${member.first_name} ${member.last_name}`,
          relationship: member.relationship,
          permissions: member.permissions,
          medicationStatus: {
            adherenceToday: meds.completionRate,
            allTaken: meds.allTaken,
            remaining: meds.totalDoses - meds.takenDoses
          },
          lastActivity: activityResult.rows[0]?.last_activity,
          pendingUpdates: parseInt(pendingResult.rows[0]?.count || 0),
          needsAttention: meds.completionRate < 100 || parseInt(pendingResult.rows[0]?.count || 0) > 0
        });
      }

      return {
        caregiverId: caregiverUserId,
        dependentCount: dependents.length,
        dependents,
        attentionNeeded: dependents.filter(d => d.needsAttention).length,
        message: dependents.length > 0 
          ? 'Family health management active'
          : 'Add family members to track their health'
      };

    } catch (error) {
      logger.error('Get family care dashboard failed:', error);
      throw error;
    }
  }

  // ============================================
  // NOTIFICATIONS
  // ============================================

  /**
   * Get pending notifications for user
   */
  async getPendingNotifications(userId) {
    try {
      const notifications = [];

      // Check medication reminders
      const meds = await this.getTodayMedications(userId);
      if (!meds.allTaken && meds.totalDoses > 0) {
        const remaining = meds.medications.filter(m => m.todayStatus !== 'taken');
        notifications.push({
          type: 'medication_reminder',
          priority: 'high',
          title: 'Medication Due',
          message: `${remaining.length} medications waiting to be taken`,
          action: 'take_medications'
        });
      }

      // Check snapshot prompts
      const pendingSnapshot = await db.query(`
        SELECT id, snapshot_type, due_date
        FROM health_snapshots
        WHERE user_id = $1
        AND status = 'pending'
        AND due_date <= NOW() + INTERVAL '3 days'
        ORDER BY due_date ASC
        LIMIT 1
      `, [userId]);

      if (pendingSnapshot.rows.length > 0) {
        const snapshot = pendingSnapshot.rows[0];
        notifications.push({
          type: 'health_snapshot',
          priority: 'medium',
          title: 'Health Update Due',
          message: `Your ${snapshot.snapshot_type} health snapshot is due`,
          dueDate: snapshot.due_date,
          action: 'complete_snapshot'
        });
      }

      // Check verification status
      const unverifiedResult = await db.query(`
        SELECT COUNT(*) as count
        FROM medical_records
        WHERE user_id = $1
        AND status = 'active'
        AND verification_status = 'unverified'
      `, [userId]);

      const unverifiedCount = parseInt(unverifiedResult.rows[0]?.count || 0);
      if (unverifiedCount > 5) {
        notifications.push({
          type: 'verification_reminder',
          priority: 'low',
          title: 'Verify Your Records',
          message: `${unverifiedCount} records could be verified for better trust`,
          action: 'verify_records'
        });
      }

      return {
        count: notifications.length,
        notifications: notifications.sort((a, b) => {
          const priority = { high: 0, medium: 1, low: 2 };
          return priority[a.priority] - priority[b.priority];
        }),
        hasActionRequired: notifications.some(n => n.priority === 'high')
      };

    } catch (error) {
      logger.error('Get notifications failed:', error);
      throw error;
    }
  }
}

module.exports = {
  HabitService
};
