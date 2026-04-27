/**
 * Audit Log API
 * Immutable access logging for transparency and trust
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { logger } = require('../utils/logger');

// In-memory audit storage (replace with database in production)
const auditLogs = new Map();

// Audit event types
const AUDIT_EVENTS = {
  IDENTITY_CREATED: 'IDENTITY_CREATED',
  IDENTITY_ACCESSED: 'IDENTITY_ACCESSED',
  IDENTITY_UPDATED: 'IDENTITY_UPDATED',
  DATA_VIEWED: 'DATA_VIEWED',
  DATA_DOWNLOADED: 'DATA_DOWNLOADED',
  DATA_SHARED: 'DATA_SHARED',
  DATA_MODIFIED: 'DATA_MODIFIED',
  MEMBER_ADDED: 'MEMBER_ADDED',
  MEMBER_REMOVED: 'MEMBER_REMOVED',
  MEMBER_ACCESSED: 'MEMBER_ACCESSED',
  SHARE_LINK_CREATED: 'SHARE_LINK_CREATED',
  SHARE_LINK_ACCESSED: 'SHARE_LINK_ACCESSED',
  SHARE_LINK_REVOKED: 'SHARE_LINK_REVOKED',
  EMERGENCY_CARD_VIEWED: 'EMERGENCY_CARD_VIEWED',
  EMERGENCY_QR_SCANNED: 'EMERGENCY_QR_SCANNED',
  TIER_UPGRADED: 'TIER_UPGRADED',
  PAYMENT_PROCESSED: 'PAYMENT_PROCESSED',
  KEY_BACKUP_CREATED: 'KEY_BACKUP_CREATED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',
  SAFE_ESCAPE_ACTIVATED: 'SAFE_ESCAPE_ACTIVATED'
};

/**
 * POST /api/audit/log
 * Create new audit entry
 */
router.post('/log', async (req, res) => {
  try {
    const {
      identityId,
      eventType,
      actor,
      target,
      details,
      ip,
      userAgent
    } = req.body;

    if (!identityId || !eventType || !actor) {
      return res.status(400).json({
        error: 'Missing required fields: identityId, eventType, actor'
      });
    }

    const entry = await createAuditEntry({
      identityId,
      eventType,
      actor,
      target,
      details,
      ip: ip || req.ip,
      userAgent: userAgent || req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      entryId: entry.id
    });

  } catch (error) {
    logger.error('Audit logging failed:', error);
    res.status(500).json({ error: 'Failed to create audit entry' });
  }
});

/**
 * GET /api/audit/:identityId
 * Get audit log for identity
 */
router.get('/:identityId', async (req, res) => {
  try {
    const { identityId } = req.params;
    const { limit = 100, offset = 0, eventType, startDate, endDate } = req.query;

    let logs = auditLogs.get(identityId) || [];

    // Filter by event type
    if (eventType) {
      logs = logs.filter(entry => entry.eventType === eventType);
    }

    // Filter by date range
    if (startDate || endDate) {
      logs = logs.filter(entry => {
        const entryDate = new Date(entry.timestamp);
        if (startDate && entryDate < new Date(startDate)) return false;
        if (endDate && entryDate > new Date(endDate)) return false;
        return true;
      });
    }

    // Sort by timestamp descending
    logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const total = logs.length;
    const paginatedLogs = logs.slice(parseInt(offset), parseInt(offset) + parseInt(limit));

    res.json({
      identityId,
      total,
      offset: parseInt(offset),
      limit: parseInt(limit),
      entries: paginatedLogs.map(formatAuditEntry)
    });

  } catch (error) {
    logger.error('Audit retrieval failed:', error);
    res.status(500).json({ error: 'Failed to retrieve audit log' });
  }
});

/**
 * GET /api/audit/:identityId/integrity
 * Verify audit log integrity
 */
router.get('/:identityId/integrity', async (req, res) => {
  try {
    const { identityId } = req.params;
    const logs = auditLogs.get(identityId) || [];

    const issues = [];

    for (let i = 0; i < logs.length; i++) {
      const entry = logs[i];
      const computedHash = computeIntegrityHash(entry);

      if (computedHash !== entry.integrity) {
        issues.push({
          entryId: entry.id,
          index: i,
          expected: entry.integrity,
          actual: computedHash,
          severity: 'critical'
        });
      }
    }

    // Check chain integrity (each entry should reference previous)
    for (let i = 1; i < logs.length; i++) {
      if (logs[i].previousHash !== logs[i - 1].integrity) {
        issues.push({
          entryId: logs[i].id,
          index: i,
          type: 'chain_break',
          message: 'Entry does not link to previous entry',
          severity: 'critical'
        });
      }
    }

    res.json({
      identityId,
      totalEntries: logs.length,
      isValid: issues.length === 0,
      issues,
      lastVerified: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Integrity check failed:', error);
    res.status(500).json({ error: 'Failed to verify integrity' });
  }
});

/**
 * GET /api/audit/:identityId/summary
 * Get audit summary/statistics
 */
router.get('/:identityId/summary', async (req, res) => {
  try {
    const { identityId } = req.params;
    const logs = auditLogs.get(identityId) || [];

    const summary = {
      totalEvents: logs.length,
      byType: {},
      byActor: {},
      recentActivity: {
        last24Hours: 0,
        last7Days: 0,
        last30Days: 0
      },
      securityEvents: {
        deniedAccess: 0,
        suspiciousActivity: 0,
        safeEscapes: 0
      }
    };

    const now = new Date();

    logs.forEach(entry => {
      // Count by type
      summary.byType[entry.eventType] = (summary.byType[entry.eventType] || 0) + 1;

      // Count by actor
      const actorKey = `${entry.actor.type}:${entry.actor.id}`;
      summary.byActor[actorKey] = (summary.byActor[actorKey] || 0) + 1;

      // Recent activity
      const entryDate = new Date(entry.timestamp);
      const hoursDiff = (now - entryDate) / (1000 * 60 * 60);

      if (hoursDiff <= 24) summary.recentActivity.last24Hours++;
      if (hoursDiff <= 24 * 7) summary.recentActivity.last7Days++;
      if (hoursDiff <= 24 * 30) summary.recentActivity.last30Days++;

      // Security events
      if (entry.eventType === AUDIT_EVENTS.ACCESS_DENIED) {
        summary.securityEvents.deniedAccess++;
      }
      if (entry.eventType === AUDIT_EVENTS.SUSPICIOUS_ACTIVITY) {
        summary.securityEvents.suspiciousActivity++;
      }
      if (entry.eventType === AUDIT_EVENTS.SAFE_ESCAPE_ACTIVATED) {
        summary.securityEvents.safeEscapes++;
      }
    });

    res.json(summary);

  } catch (error) {
    logger.error('Summary generation failed:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Helper functions
async function createAuditEntry({ identityId, eventType, actor, target, details, ip, userAgent }) {
  const logs = auditLogs.get(identityId) || [];

  const previousHash = logs.length > 0 ? logs[logs.length - 1].integrity : 'genesis';

  const entry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    identityId,
    eventType,
    actor,
    target: target || { type: 'self', id: identityId },
    details: details || {},
    ip,
    userAgent,
    timestamp: new Date().toISOString(),
    previousHash
  };

  // Compute integrity hash
  entry.integrity = computeIntegrityHash(entry);

  logs.push(entry);

  // Keep only last 5000 entries
  if (logs.length > 5000) {
    logs.shift();
  }

  auditLogs.set(identityId, logs);

  logger.info(`Audit: ${eventType} | ${actor.id} → ${identityId}`);

  return entry;
}

function computeIntegrityHash(entry) {
  const data = JSON.stringify({
    eventType: entry.eventType,
    actor: entry.actor,
    target: entry.target,
    timestamp: entry.timestamp,
    previousHash: entry.previousHash
  });

  return crypto
    .createHash('sha256')
    .update(data)
    .digest('hex')
    .slice(0, 16);
}

function formatAuditEntry(entry) {
  const timeAgo = getTimeAgo(new Date(entry.timestamp));

  const descriptions = {
    [AUDIT_EVENTS.IDENTITY_CREATED]: 'Origin identity created',
    [AUDIT_EVENTS.IDENTITY_ACCESSED]: 'Identity accessed',
    [AUDIT_EVENTS.DATA_VIEWED]: 'Health data viewed',
    [AUDIT_EVENTS.DATA_DOWNLOADED]: 'Records downloaded',
    [AUDIT_EVENTS.DATA_SHARED]: 'Data shared with third party',
    [AUDIT_EVENTS.MEMBER_ADDED]: 'Family member added',
    [AUDIT_EVENTS.MEMBER_ACCESSED]: 'Family member data accessed',
    [AUDIT_EVENTS.SHARE_LINK_CREATED]: 'Sharing link created',
    [AUDIT_EVENTS.SHARE_LINK_ACCESSED]: 'Shared data accessed',
    [AUDIT_EVENTS.EMERGENCY_CARD_VIEWED]: 'Emergency card viewed',
    [AUDIT_EVENTS.TIER_UPGRADED]: 'Account upgraded',
    [AUDIT_EVENTS.ACCESS_DENIED]: 'Access denied',
    [AUDIT_EVENTS.SUSPICIOUS_ACTIVITY]: 'Suspicious activity detected',
    [AUDIT_EVENTS.SAFE_ESCAPE_ACTIVATED]: 'Safe escape mode activated'
  };

  return {
    ...entry,
    timeAgo,
    description: descriptions[entry.eventType] || entry.eventType,
    severity: getEventSeverity(entry.eventType)
  };
}

function getTimeAgo(date) {
  const now = new Date();
  const diff = now - date;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString();
}

function getEventSeverity(eventType) {
  const critical = [
    AUDIT_EVENTS.ACCESS_DENIED,
    AUDIT_EVENTS.SUSPICIOUS_ACTIVITY,
    AUDIT_EVENTS.SAFE_ESCAPE_ACTIVATED
  ];

  const warning = [
    AUDIT_EVENTS.DATA_DOWNLOADED,
    AUDIT_EVENTS.MEMBER_ACCESSED,
    AUDIT_EVENTS.SHARE_LINK_REVOKED
  ];

  const info = [
    AUDIT_EVENTS.IDENTITY_CREATED,
    AUDIT_EVENTS.TIER_UPGRADED
  ];

  if (critical.includes(eventType)) return 'critical';
  if (warning.includes(eventType)) return 'warning';
  if (info.includes(eventType)) return 'info';

  return 'default';
}

module.exports = router;
