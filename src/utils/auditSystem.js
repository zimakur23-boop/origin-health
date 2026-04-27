/**
 * ORIGIN Audit System
 * Immutable access logs for transparency and trust
 * Every access is recorded: who, what, when, where
 */

import { secureStorage } from './encryption';

// Audit event types
export const AUDIT_EVENTS = {
  // Identity events
  IDENTITY_CREATED: 'IDENTITY_CREATED',
  IDENTITY_ACCESSED: 'IDENTITY_ACCESSED',
  IDENTITY_UPDATED: 'IDENTITY_UPDATED',
  
  // Data access events
  DATA_VIEWED: 'DATA_VIEWED',
  DATA_DOWNLOADED: 'DATA_DOWNLOADED',
  DATA_SHARED: 'DATA_SHARED',
  DATA_MODIFIED: 'DATA_MODIFIED',
  
  // Family events
  MEMBER_ADDED: 'MEMBER_ADDED',
  MEMBER_REMOVED: 'MEMBER_REMOVED',
  MEMBER_ACCESSED: 'MEMBER_ACCESSED',
  
  // Sharing events
  SHARE_LINK_CREATED: 'SHARE_LINK_CREATED',
  SHARE_LINK_ACCESSED: 'SHARE_LINK_ACCESSED',
  SHARE_LINK_REVOKED: 'SHARE_LINK_REVOKED',
  
  // Emergency events
  EMERGENCY_CARD_VIEWED: 'EMERGENCY_CARD_VIEWED',
  EMERGENCY_QR_SCANNED: 'EMERGENCY_QR_SCANNED',
  
  // Payment events
  TIER_UPGRADED: 'TIER_UPGRADED',
  PAYMENT_PROCESSED: 'PAYMENT_PROCESSED',
  
  // Security events
  KEY_BACKUP_CREATED: 'KEY_BACKUP_CREATED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY'
};

// Create audit log entry
export const createAuditEntry = async (eventType, actor, target, details, encryptionKey) => {
  const entry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    eventType,
    actor: {
      id: actor.id,
      type: actor.type, // 'self', 'parent', 'doctor', 'hospital', 'emergency'
      name: actor.name || 'Unknown'
    },
    target: {
      id: target.id,
      type: target.type, // 'identity', 'member', 'record', 'emergency_card'
      dataType: target.dataType || 'general'
    },
    details: {
      ...details,
      ipAddress: 'client-side', // In production: from server
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    },
    timestamp: new Date().toISOString(),
    integrity: null // Will be computed
  };
  
  // Compute integrity hash (simplified - in production use proper hashing)
  entry.integrity = await computeEntryHash(entry);
  
  // Load existing audit log
  let auditLog = await loadAuditLog(target.id, encryptionKey);
  
  // Add new entry
  auditLog.push(entry);
  
  // Keep only last 5000 entries to prevent storage bloat
  if (auditLog.length > 5000) {
    auditLog = auditLog.slice(-5000);
  }
  
  // Save
  await saveAuditLog(target.id, auditLog, encryptionKey);
  
  // Also log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log('[ORIGIN AUDIT]', entry.eventType, '-', actor.name, '→', target.type);
  }
  
  return entry;
};

// Compute integrity hash for tamper detection
const computeEntryHash = async (entry) => {
  const data = JSON.stringify({
    eventType: entry.eventType,
    actor: entry.actor,
    target: entry.target,
    timestamp: entry.timestamp
  });
  
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16); // Short hash for display
};

// Load audit log from secure storage
const loadAuditLog = async (identityId, encryptionKey) => {
  try {
    const stored = await secureStorage.get(`audit_${identityId}`, encryptionKey);
    return stored || [];
  } catch (error) {
    console.error('Failed to load audit log:', error);
    return [];
  }
};

// Save audit log to secure storage
const saveAuditLog = async (identityId, auditLog, encryptionKey) => {
  try {
    await secureStorage.set(`audit_${identityId}`, auditLog, encryptionKey);
  } catch (error) {
    console.error('Failed to save audit log:', error);
    throw new Error('Audit log persistence failed');
  }
};

// Get recent audit entries
export const getRecentAudits = async (identityId, encryptionKey, limit = 50) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  return auditLog.slice(-limit).reverse();
};

// Get audit entries by type
export const getAuditsByType = async (identityId, eventType, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  return auditLog.filter(entry => entry.eventType === eventType).reverse();
};

// Get audit entries by actor
export const getAuditsByActor = async (identityId, actorId, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  return auditLog.filter(entry => entry.actor.id === actorId).reverse();
};

// Get emergency access logs
export const getEmergencyAccessLogs = async (identityId, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  return auditLog.filter(entry => 
    entry.eventType === AUDIT_EVENTS.EMERGENCY_CARD_VIEWED ||
    entry.eventType === AUDIT_EVENTS.EMERGENCY_QR_SCANNED
  ).reverse();
};

// Get sharing access logs
export const getSharingAccessLogs = async (identityId, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  return auditLog.filter(entry => 
    entry.eventType === AUDIT_EVENTS.SHARE_LINK_CREATED ||
    entry.eventType === AUDIT_EVENTS.SHARE_LINK_ACCESSED ||
    entry.eventType === AUDIT_EVENTS.SHARE_LINK_REVOKED
  ).reverse();
};

// Get family access logs
export const getFamilyAccessLogs = async (identityId, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  return auditLog.filter(entry => 
    entry.eventType === AUDIT_EVENTS.MEMBER_ACCESSED ||
    entry.actor.type === 'parent' ||
    entry.actor.type === 'child'
  ).reverse();
};

// Format audit entry for display
export const formatAuditEntry = (entry) => {
  const timeAgo = getTimeAgo(new Date(entry.timestamp));
  
  const eventDescriptions = {
    [AUDIT_EVENTS.IDENTITY_CREATED]: 'Origin identity created',
    [AUDIT_EVENTS.IDENTITY_ACCESSED]: 'Identity accessed',
    [AUDIT_EVENTS.DATA_VIEWED]: 'Health data viewed',
    [AUDIT_EVENTS.DATA_DOWNLOADED]: 'Records downloaded',
    [AUDIT_EVENTS.DATA_SHARED]: 'Data shared with third party',
    [AUDIT_EVENTS.MEMBER_ADDED]: 'Family member added',
    [AUDIT_EVENTS.MEMBER_ACCESSED]: 'Family member data accessed',
    [AUDIT_EVENTS.SHARE_LINK_CREATED]: 'Sharing link created',
    [AUDIT_EVENTS.SHARE_LINK_ACCESSED]: 'Shared data accessed',
    [AUDIT_EVENTS.SHARE_LINK_REVOKED]: 'Sharing access revoked',
    [AUDIT_EVENTS.EMERGENCY_CARD_VIEWED]: 'Emergency card viewed',
    [AUDIT_EVENTS.EMERGENCY_QR_SCANNED]: 'Emergency QR scanned',
    [AUDIT_EVENTS.TIER_UPGRADED]: 'Account upgraded',
    [AUDIT_EVENTS.ACCESS_DENIED]: 'Access denied',
    [AUDIT_EVENTS.SUSPICIOUS_ACTIVITY]: 'Suspicious activity detected'
  };
  
  return {
    ...entry,
    timeAgo,
    description: eventDescriptions[entry.eventType] || entry.eventType,
    severity: getEventSeverity(entry.eventType)
  };
};

// Get human-readable time ago
const getTimeAgo = (date) => {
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
};

// Get event severity for UI styling
const getEventSeverity = (eventType) => {
  const criticalEvents = [
    AUDIT_EVENTS.ACCESS_DENIED,
    AUDIT_EVENTS.SUSPICIOUS_ACTIVITY,
    AUDIT_EVENTS.SHARE_LINK_REVOKED
  ];
  
  const warningEvents = [
    AUDIT_EVENTS.DATA_DOWNLOADED,
    AUDIT_EVENTS.MEMBER_ACCESSED
  ];
  
  const infoEvents = [
    AUDIT_EVENTS.IDENTITY_CREATED,
    AUDIT_EVENTS.TIER_UPGRADED
  ];
  
  if (criticalEvents.includes(eventType)) return 'critical';
  if (warningEvents.includes(eventType)) return 'warning';
  if (infoEvents.includes(eventType)) return 'info';
  
  return 'default';
};

// Verify audit log integrity (detect tampering)
export const verifyAuditIntegrity = async (identityId, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  
  const issues = [];
  
  for (let i = 0; i < auditLog.length; i++) {
    const entry = auditLog[i];
    const computedHash = await computeEntryHash(entry);
    
    if (computedHash !== entry.integrity) {
      issues.push({
        entry: entry.id,
        expected: entry.integrity,
        actual: computedHash,
        index: i
      });
    }
  }
  
  return {
    isValid: issues.length === 0,
    totalEntries: auditLog.length,
    issues
  };
};

// Export audit log (for user data export)
export const exportAuditLog = async (identityId, encryptionKey) => {
  const auditLog = await loadAuditLog(identityId, encryptionKey);
  
  return {
    exportDate: new Date().toISOString(),
    identityId,
    totalEntries: auditLog.length,
    entries: auditLog,
    integrity: await computeExportHash(auditLog)
  };
};

// Compute hash for entire export
const computeExportHash = async (entries) => {
  const data = JSON.stringify(entries.map(e => e.integrity));
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};
