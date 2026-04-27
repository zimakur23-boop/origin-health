/**
 * ORIGIN Abuse Prevention System
 * Safety mechanisms for family health data
 * Dual-control, age-based privacy, safe escape mode
 */

const { logger } = require('./logger');

// Risk levels for actions
const RISK_LEVELS = {
  LOW: 'low',           // View own data
  MEDIUM: 'medium',     // View family member data
  HIGH: 'high',         // Modify family member data
  CRITICAL: 'critical'  // Delete records, change ownership
};

// Actions that require dual-control
const DUAL_CONTROL_ACTIONS = [
  'DELETE_RECORD',
  'CHANGE_IDENTITY_OWNER',
  'REVOKE_HOSPITAL_ACCESS_PERMANENT',
  'REMOVE_ADULT_MEMBER',
  'DOWNGRADE_SUBSCRIPTION',
  'EXPORT_ALL_DATA'
];

// Age-based privacy phases
const PRIVACY_PHASES = {
  INFANT: { min: 0, max: 12, phase: 'infant' },
  CHILD: { min: 12, max: 18, phase: 'adolescent' },
  ADULT: { min: 18, max: null, phase: 'adult' }
};

/**
 * Calculate privacy phase based on age
 */
function getPrivacyPhase(dateOfBirth) {
  if (!dateOfBirth) return PRIVACY_PHASES.ADULT.phase;
  
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  if (age < PRIVACY_PHASES.INFANT.max) return PRIVACY_PHASES.INFANT.phase;
  if (age < PRIVACY_PHASES.CHILD.max) return PRIVACY_PHASES.CHILD.phase;
  return PRIVACY_PHASES.ADULT.phase;
}

/**
 * Check if action requires dual-control
 */
function requiresDualControl(action, actor, target) {
  // Always require dual-control for critical actions
  if (DUAL_CONTROL_ACTIONS.includes(action)) {
    return {
      required: true,
      reason: 'Critical action requires dual authorization',
      approvers: getRequiredApprovers(action, actor, target)
    };
  }
  
  // Require dual-control when acting on adult family member
  if (target && target.relationship !== 'self') {
    const targetPhase = getPrivacyPhase(target.dateOfBirth);
    
    if (targetPhase === 'adult' && action.includes('MODIFY')) {
      return {
        required: true,
        reason: 'Modifying adult family member data requires their consent',
        approvers: ['target_member', 'primary_account_holder']
      };
    }
  }
  
  return { required: false };
}

/**
 * Get required approvers for dual-control
 */
function getRequiredApprovers(action, actor, target) {
  const approvers = [];
  
  switch (action) {
    case 'DELETE_RECORD':
      approvers.push('primary_account_holder');
      if (target && target.relationship !== 'self') {
        approvers.push('target_member');
      }
      break;
      
    case 'CHANGE_IDENTITY_OWNER':
      approvers.push('current_owner', 'new_owner', 'system_admin');
      break;
      
    case 'REMOVE_ADULT_MEMBER':
      approvers.push('member_being_removed', 'primary_account_holder');
      break;
      
    default:
      approvers.push('primary_account_holder', 'secondary_approver');
  }
  
  return approvers;
}

/**
 * Validate family access permission
 * Returns permission decision with boundaries
 */
function validateFamilyAccess(actor, target, action, data) {
  const actorPhase = getPrivacyPhase(actor.dateOfBirth);
  const targetPhase = getPrivacyPhase(target.dateOfBirth);
  
  // Log all access attempts
  logger.info(`Family access check: ${actor.id} → ${target.id} | ${action}`);
  
  // Self-access is always allowed (with audit)
  if (actor.id === target.id) {
    return {
      allowed: true,
      level: 'full',
      boundaries: [],
      audit: true
    };
  }
  
  // Parent accessing child
  if (actor.relationship === 'parent' && target.relationship === 'child') {
    if (targetPhase === 'infant') {
      return {
        allowed: true,
        level: 'full',
        boundaries: ['audit_all_access'],
        audit: true,
        phase: 'infant_guardian_control'
      };
    }
    
    if (targetPhase === 'adolescent') {
      // Dual-visibility: both see, parent controls
      return {
        allowed: true,
        level: 'manage',
        boundaries: ['child_can_view_own', 'child_notification_required'],
        audit: true,
        phase: 'adolescent_dual_control'
      };
    }
    
    if (targetPhase === 'adult') {
      // Adult child: requires consent
      return {
        allowed: false,
        level: 'none',
        reason: 'Adult child data requires explicit consent',
        consentRequired: true,
        audit: true
      };
    }
  }
  
  // Spouse access
  if (actor.relationship === 'spouse' && target.relationship === 'spouse') {
    return {
      allowed: true,
      level: 'view',
      boundaries: ['time_limited', 'mutual_consent'],
      audit: true,
      requiresConsent: true
    };
  }
  
  // Default deny
  return {
    allowed: false,
    level: 'none',
    reason: 'Unauthorized relationship for this action',
    audit: true
  };
}

/**
 * Safe Escape Mode
 * Emergency lockout for abuse scenarios
 */
function activateSafeEscape(identityId, userId, reason) {
  logger.warn(`Safe Escape activated: ${identityId} by ${userId}`);
  
  return {
    activated: true,
    timestamp: new Date().toISOString(),
    effects: {
      // Revoke all family access
      familyAccessRevoked: true,
      // Lock to self-only
      selfOnlyMode: true,
      // Emergency card still works
      emergencyAccess: true,
      // Require re-authentication for everything
      forceReauth: true,
      // Disable sharing temporarily
      sharingDisabled: true,
      // Alert trusted contacts
      trustedContactsAlerted: true
    },
    recovery: {
      // Requires video verification + ID upload
      requiresVerification: true,
      // 24-hour cooldown before family access can be restored
      cooldownHours: 24,
      // Manual review for restoring family connections
      manualReviewRequired: true
    },
    audit: {
      action: 'SAFE_ESCAPE_ACTIVATED',
      reason,
      timestamp: new Date().toISOString(),
      immutable: true
    }
  };
}

/**
 * Ownership transition (automatic at 18)
 */
function transitionOwnership(childIdentity, parentIdentity) {
  const childAge = calculateAge(childIdentity.profile.dateOfBirth);
  
  if (childAge < 18) {
    return {
      transitioned: false,
      reason: 'Ownership transition only occurs at age 18',
      scheduledDate: calculate18thBirthday(childIdentity.profile.dateOfBirth)
    };
  }
  
  logger.info(`Ownership transition: ${childIdentity.id} → self`);
  
  return {
    transitioned: true,
    timestamp: new Date().toISOString(),
    changes: {
      // Child gains full control
      owner: childIdentity.id,
      // Parent becomes "emergency contact" with view-only
      parentRole: 'emergency_contact_view_only',
      // All permissions transfer
      permissions: {
        view: ['self', 'parent_with_consent'],
        edit: ['self'],
        share: ['self'],
        delete: ['self']
      }
    },
    notification: {
      childNotified: true,
      parentNotified: true,
      message: 'You now have full control of your ORIGIN identity'
    }
  };
}

/**
 * Detect suspicious family access patterns
 */
function detectAbusePatterns(accessLog, userId) {
  const patterns = {
    excessiveAccess: false,
    offHoursAccess: false,
    dataHoarding: false,
    coercionIndicators: false
  };
  
  // Check for excessive access (more than 10 views per day)
  const today = new Date().toDateString();
  const todayAccesses = accessLog.filter(entry => 
    new Date(entry.timestamp).toDateString() === today &&
    entry.actor === userId
  );
  
  if (todayAccesses.length > 10) {
    patterns.excessiveAccess = true;
    patterns.details = ` ${todayAccesses.length} accesses today`;
  }
  
  // Check for off-hours access (midnight to 6am)
  const offHoursAccesses = accessLog.filter(entry => {
    const hour = new Date(entry.timestamp).getHours();
    return hour >= 0 && hour < 6 && entry.actor === userId;
  });
  
  if (offHoursAccesses.length > 3) {
    patterns.offHoursAccess = true;
  }
  
  // Check for data hoarding (multiple exports)
  const exports = accessLog.filter(entry => 
    entry.action === 'EXPORT_ALL_DATA' && entry.actor === userId
  );
  
  if (exports.length > 2) {
    patterns.dataHoarding = true;
  }
  
  return {
    suspicious: Object.values(patterns).some(p => p === true),
    patterns,
    recommendation: patterns.suspicious ? 'review_access' : 'none'
  };
}

/**
 * Generate consent request for sensitive actions
 */
function generateConsentRequest(action, requester, target, details) {
  return {
    id: `consent_${Date.now()}`,
    action,
    requester: {
      id: requester.id,
      name: requester.name,
      relationship: requester.relationship
    },
    target: {
      id: target.id,
      name: target.name,
      relationship: target.relationship
    },
    details,
    status: 'pending',
    requestedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
    requiredConfirmations: target.relationship === 'adult' ? 1 : 2,
    currentConfirmations: 0,
    confirmations: []
  };
}

// Helper functions
function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return 0;
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
}

function calculate18thBirthday(dateOfBirth) {
  const birth = new Date(dateOfBirth);
  return new Date(birth.getFullYear() + 18, birth.getMonth(), birth.getDate()).toISOString();
}

module.exports = {
  RISK_LEVELS,
  DUAL_CONTROL_ACTIONS,
  PRIVACY_PHASES,
  getPrivacyPhase,
  requiresDualControl,
  validateFamilyAccess,
  activateSafeEscape,
  transitionOwnership,
  detectAbusePatterns,
  generateConsentRequest
};
