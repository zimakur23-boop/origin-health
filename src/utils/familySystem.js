/**
 * ORIGIN Family System
 * Multi-person health graph with permission boundaries
 * Individual vs Family tier management
 */

import { secureStorage, generateUserKey } from './encryption';

// Account tier definitions
export const ACCOUNT_TIERS = {
  INDIVIDUAL: {
    id: 'individual',
    name: 'Individual',
    maxMembers: 1,
    features: ['emergency_card', 'basic_vault', 'self_access'],
    price: 0, // Free
    priceCurrency: 'USD'
  },
  FAMILY: {
    id: 'family',
    name: 'Family',
    maxMembers: 4, // Primary + 3 linked
    features: [
      'emergency_card',
      'full_vault',
      'family_graph',
      'member_management',
      'shared_emergency',
      'pediatric_tracking',
      'elder_tracking',
      'doctor_sharing_per_member'
    ],
    price: 9.99,
    priceCurrency: 'USD',
    billingPeriod: 'month'
  }
};

// Member relationship types
export const RELATIONSHIP_TYPES = {
  CHILD: 'child',
  SPOUSE: 'spouse',
  PARENT: 'parent',
  SIBLING: 'sibling',
  GUARDIAN: 'guardian',
  DEPENDENT: 'dependent'
};

// Permission levels
export const PERMISSION_LEVELS = {
  NONE: 'none',
  EMERGENCY_ONLY: 'emergency_only',
  VIEW: 'view',
  MANAGE: 'manage',
  FULL: 'full'
};

// Lifecycle phases
export const LIFECYCLE_PHASES = {
  INFANT: { minAge: 0, maxAge: 12, ownership: 'parent_guardian' },
  ADOLESCENT: { minAge: 12, maxAge: 18, ownership: 'dual_control' },
  ADULT: { minAge: 18, maxAge: null, ownership: 'self' }
};

// Create a new ORIGIN identity
export const createOriginIdentity = async (profile, tier = 'INDIVIDUAL') => {
  const identityId = `origin_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const encryptionKey = generateUserKey();
  
  const identity = {
    id: identityId,
    createdAt: new Date().toISOString(),
    tier: tier,
    status: 'active',
    encryptionKey: encryptionKey, // In production: never store raw key, use key derivation
    profile: {
      ...profile,
      dateOfBirth: profile.dateOfBirth,
      bloodGroup: profile.bloodGroup || null
    },
    emergencyData: {
      bloodGroup: profile.bloodGroup || null,
      allergies: [],
      conditions: [],
      emergencyContact: null,
      medications: []
    },
    members: tier === 'FAMILY' ? [] : null,
    auditLog: [],
    permissions: {
      self: PERMISSION_LEVELS.FULL
    }
  };
  
  // Store encrypted
  await secureStorage.set(identityId, identity, encryptionKey);
  
  return {
    identityId,
    encryptionKey, // Return once for user to save
    identity
  };
};

// Add family member (Family tier only)
export const addFamilyMember = async (primaryIdentityId, memberProfile, relationship, encryptionKey) => {
  // Load primary identity
  const primaryIdentity = await secureStorage.get(primaryIdentityId, encryptionKey);
  
  if (!primaryIdentity) {
    throw new Error('Primary identity not found');
  }
  
  if (primaryIdentity.tier !== 'FAMILY') {
    throw new Error('Family tier required to add members');
  }
  
  if (primaryIdentity.members && primaryIdentity.members.length >= ACCOUNT_TIERS.FAMILY.maxMembers - 1) {
    throw new Error(`Family plan maximum is ${ACCOUNT_TIERS.FAMILY.maxMembers} members`);
  }
  
  // Create member identity
  const memberResult = await createOriginIdentity(memberProfile, 'INDIVIDUAL');
  
  // Link to family
  const memberRecord = {
    identityId: memberResult.identityId,
    relationship: relationship,
    addedAt: new Date().toISOString(),
    addedBy: primaryIdentityId,
    permissions: calculateDefaultPermissions(relationship, memberProfile.dateOfBirth),
    status: 'active'
  };
  
  // Update primary identity
  primaryIdentity.members = primaryIdentity.members || [];
  primaryIdentity.members.push(memberRecord);
  
  // Log the action
  primaryIdentity.auditLog.push({
    action: 'MEMBER_ADDED',
    memberId: memberResult.identityId,
    timestamp: new Date().toISOString(),
    actor: primaryIdentityId
  });
  
  // Save
  await secureStorage.set(primaryIdentityId, primaryIdentity, encryptionKey);
  
  return {
    memberId: memberResult.identityId,
    memberRecord
  };
};

// Calculate default permissions based on relationship and age
const calculateDefaultPermissions = (relationship, dateOfBirth) => {
  const age = calculateAge(dateOfBirth);
  const phase = getLifecyclePhase(age);
  
  switch (relationship) {
    case RELATIONSHIP_TYPES.CHILD:
      if (phase === 'INFANT') {
        return {
          primary: PERMISSION_LEVELS.FULL,
          member: PERMISSION_LEVELS.NONE
        };
      } else if (phase === 'ADOLESCENT') {
        return {
          primary: PERMISSION_LEVELS.MANAGE,
          member: PERMISSION_LEVELS.VIEW
        };
      } else {
        return {
          primary: PERMISSION_LEVELS.VIEW,
          member: PERMISSION_LEVELS.FULL
        };
      }
      
    case RELATIONSHIP_TYPES.SPOUSE:
      return {
        primary: PERMISSION_LEVELS.VIEW,
        member: PERMISSION_LEVELS.FULL
      };
      
    case RELATIONSHIP_TYPES.PARENT:
      return {
        primary: PERMISSION_LEVELS.MANAGE,
        member: PERMISSION_LEVELS.FULL
      };
      
    default:
      return {
        primary: PERMISSION_LEVELS.VIEW,
        member: PERMISSION_LEVELS.FULL
      };
  }
};

// Calculate age from date of birth
const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
};

// Get lifecycle phase
const getLifecyclePhase = (age) => {
  if (age === null) return 'ADULT';
  if (age < LIFECYCLE_PHASES.INFANT.maxAge) return 'INFANT';
  if (age < LIFECYCLE_PHASES.ADOLESCENT.maxAge) return 'ADOLESCENT';
  return 'ADULT';
};

// Check if user can access member's data
export const canAccessMemberData = (primaryIdentity, memberId, accessType = 'full') => {
  const member = primaryIdentity.members?.find(m => m.identityId === memberId);
  
  if (!member) {
    return { allowed: false, reason: 'Member not found' };
  }
  
  if (member.status !== 'active') {
    return { allowed: false, reason: 'Member account not active' };
  }
  
  const permissions = member.permissions;
  
  if (accessType === 'emergency') {
    // Emergency access is more permissive
    return { allowed: true, level: PERMISSION_LEVELS.EMERGENCY_ONLY };
  }
  
  if (permissions.primary === PERMISSION_LEVELS.NONE) {
    return { allowed: false, reason: 'No permission to access this member\'s data' };
  }
  
  if (permissions.primary === PERMISSION_LEVELS.EMERGENCY_ONLY && accessType !== 'emergency') {
    return { allowed: false, reason: 'Emergency access only' };
  }
  
  return { 
    allowed: true, 
    level: permissions.primary,
    memberAge: calculateAge(member.dateOfBirth),
    lifecyclePhase: getLifecyclePhase(calculateAge(member.dateOfBirth))
  };
};

// Get emergency data for a member (minimal, life-saving only)
export const getMemberEmergencyData = async (memberIdentityId, encryptionKey) => {
  const identity = await secureStorage.get(memberIdentityId, encryptionKey);
  
  if (!identity) {
    return null;
  }
  
  // Return only emergency-safe data
  return {
    id: identity.id,
    bloodGroup: identity.emergencyData?.bloodGroup,
    allergies: identity.emergencyData?.allergies || [],
    conditions: identity.emergencyData?.conditions || [],
    emergencyContact: identity.emergencyData?.emergencyContact,
    medications: identity.emergencyData?.medications || [],
    name: identity.profile?.firstName && identity.profile?.lastName 
      ? `${identity.profile.firstName} ${identity.profile.lastName}`
      : 'Unknown'
  };
};

// Upgrade account tier
export const upgradeTier = async (identityId, newTier, encryptionKey) => {
  const identity = await secureStorage.get(identityId, encryptionKey);
  
  if (!identity) {
    throw new Error('Identity not found');
  }
  
  const oldTier = identity.tier;
  identity.tier = newTier;
  
  // Initialize members array if upgrading to family
  if (newTier === 'FAMILY' && oldTier === 'INDIVIDUAL') {
    identity.members = [];
  }
  
  // Log upgrade
  identity.auditLog.push({
    action: 'TIER_UPGRADED',
    from: oldTier,
    to: newTier,
    timestamp: new Date().toISOString()
  });
  
  await secureStorage.set(identityId, identity, encryptionKey);
  
  return identity;
};

// Log access for audit trail
export const logAccess = async (identityId, action, actor, details, encryptionKey) => {
  const identity = await secureStorage.get(identityId, encryptionKey);
  
  if (!identity) {
    throw new Error('Identity not found');
  }
  
  identity.auditLog.push({
    action,
    actor,
    details,
    timestamp: new Date().toISOString(),
    ip: 'client-side', // In production: get from server
    userAgent: navigator.userAgent
  });
  
  // Keep only last 1000 entries to prevent bloat
  if (identity.auditLog.length > 1000) {
    identity.auditLog = identity.auditLog.slice(-1000);
  }
  
  await secureStorage.set(identityId, identity, encryptionKey);
};

// Get audit log
export const getAuditLog = async (identityId, encryptionKey, limit = 100) => {
  const identity = await secureStorage.get(identityId, encryptionKey);
  
  if (!identity) {
    return [];
  }
  
  return identity.auditLog.slice(-limit).reverse();
};

// Family plan limits
export const getFamilyLimits = (tier) => {
  return ACCOUNT_TIERS[tier] || ACCOUNT_TIERS.INDIVIDUAL;
};

// Check if can add more family members
export const canAddFamilyMember = (primaryIdentity) => {
  if (primaryIdentity.tier !== 'FAMILY') {
    return { canAdd: false, reason: 'Family tier required' };
  }
  
  const currentMembers = primaryIdentity.members?.length || 0;
  const maxMembers = ACCOUNT_TIERS.FAMILY.maxMembers - 1; // Excluding primary
  
  if (currentMembers >= maxMembers) {
    return { 
      canAdd: false, 
      reason: `Maximum ${ACCOUNT_TIERS.FAMILY.maxMembers} members allowed`,
      current: currentMembers,
      max: maxMembers
    };
  }
  
  return { 
    canAdd: true, 
    remaining: maxMembers - currentMembers,
    current: currentMembers,
    max: maxMembers
  };
};
