/**
 * Subscription Management API
 * ORIGIN tier system: Individual (Free) vs Family (Paid)
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

// Subscription tiers (match client-side ACCOUNT_TIERS)
const SUBSCRIPTION_TIERS = {
  INDIVIDUAL: {
    id: 'individual',
    name: 'Individual',
    maxMembers: 1,
    features: [
      'emergency_card',
      'basic_vault',
      'self_access',
      'local_storage',
      'offline_emergency'
    ],
    limits: {
      storageMB: 100,
      documents: 10,
      historyEntries: 50,
      sharingLinks: 0
    },
    price: 0,
    priceCurrency: 'USD',
    billingPeriod: 'free'
  },
  FAMILY: {
    id: 'family',
    name: 'Family',
    maxMembers: 4, // Primary + 3
    features: [
      'emergency_card',
      'full_vault',
      'family_graph',
      'member_management',
      'shared_emergency',
      'pediatric_tracking',
      'elder_tracking',
      'doctor_sharing_per_member',
      'cloud_backup',
      'priority_support',
      'export_reports',
      'audit_logs'
    ],
    limits: {
      storageMB: 5000, // 5GB
      documents: 1000,
      historyEntries: 10000,
      sharingLinks: 100
    },
    price: 9.99,
    priceCurrency: 'USD',
    billingPeriod: 'month'
  },
  FAMILY_ANNUAL: {
    id: 'family_annual',
    name: 'Family (Annual)',
    maxMembers: 4,
    features: [
      // Same as monthly
    ],
    limits: {
      storageMB: 5000,
      documents: 1000,
      historyEntries: 10000,
      sharingLinks: 100
    },
    price: 99.99, // 2 months free
    priceCurrency: 'USD',
    billingPeriod: 'year',
    discount: '17%'
  }
};

// In-memory store (replace with database in production)
const subscriptions = new Map();

/**
 * GET /api/subscriptions/tiers
 * Get all available subscription tiers
 */
router.get('/tiers', (req, res) => {
  res.json({
    tiers: Object.values(SUBSCRIPTION_TIERS),
    recommended: 'FAMILY'
  });
});

/**
 * GET /api/subscriptions/:userId
 * Get user's current subscription
 */
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // In production: Query database
    const subscription = subscriptions.get(userId) || {
      userId,
      tier: 'INDIVIDUAL',
      status: 'active',
      createdAt: new Date().toISOString(),
      expiresAt: null,
      features: SUBSCRIPTION_TIERS.INDIVIDUAL.features,
      limits: SUBSCRIPTION_TIERS.INDIVIDUAL.limits,
      members: []
    };

    // Calculate usage (in production: query actual data)
    const usage = await calculateUsage(userId);

    res.json({
      ...subscription,
      usage,
      tierDetails: SUBSCRIPTION_TIERS[subscription.tier],
      canUpgrade: subscription.tier === 'INDIVIDUAL',
      upgradeUrl: subscription.tier === 'INDIVIDUAL' ? '/api/subscriptions/upgrade' : null
    });

  } catch (error) {
    logger.error('Failed to get subscription:', error);
    res.status(500).json({ error: 'Failed to retrieve subscription' });
  }
});

/**
 * POST /api/subscriptions/upgrade
 * Upgrade to paid tier
 */
router.post('/upgrade', async (req, res) => {
  try {
    const { 
      userId, 
      tier = 'FAMILY', 
      billingPeriod = 'month',
      paymentMethod,
      paymentTransactionId 
    } = req.body;

    if (!userId || !paymentTransactionId) {
      return res.status(400).json({ 
        error: 'Missing required fields: userId, paymentTransactionId' 
      });
    }

    const tierKey = billingPeriod === 'year' ? 'FAMILY_ANNUAL' : 'FAMILY';
    const tierConfig = SUBSCRIPTION_TIERS[tierKey];

    if (!tierConfig) {
      return res.status(400).json({ error: 'Invalid tier' });
    }

    // In production: Verify payment transaction
    // const payment = await verifyPayment(paymentTransactionId);
    // if (!payment || payment.status !== 'completed') {
    //   return res.status(400).json({ error: 'Payment not verified' });
    // }

    // Calculate subscription dates
    const now = new Date();
    const periodMonths = billingPeriod === 'year' ? 12 : 1;
    const expiresAt = new Date(now);
    expiresAt.setMonth(expiresAt.getMonth() + periodMonths);

    const subscription = {
      id: `sub_${uuidv4().split('-')[0]}`,
      userId,
      tier: tierKey,
      status: 'active',
      billingPeriod,
      price: tierConfig.price,
      currency: tierConfig.priceCurrency,
      paymentMethod,
      paymentTransactionId,
      features: tierConfig.features,
      limits: tierConfig.limits,
      members: [], // Can add up to maxMembers - 1
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      renewedAt: null,
      cancelledAt: null
    };

    // Store subscription
    subscriptions.set(userId, subscription);

    logger.info(`Subscription upgraded: ${userId} → ${tierKey}`);

    res.json({
      success: true,
      subscription: {
        id: subscription.id,
        tier: subscription.tier,
        status: subscription.status,
        expiresAt: subscription.expiresAt,
        maxMembers: tierConfig.maxMembers,
        currentMembers: 0,
        features: subscription.features
      },
      message: `Successfully upgraded to ${tierConfig.name}`
    });

  } catch (error) {
    logger.error('Subscription upgrade failed:', error);
    res.status(500).json({ error: 'Failed to upgrade subscription' });
  }
});

/**
 * POST /api/subscriptions/downgrade
 * Downgrade to free tier
 */
router.post('/downgrade', async (req, res) => {
  try {
    const { userId } = req.body;

    const subscription = subscriptions.get(userId);
    if (!subscription) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    // In production: Handle refund if applicable
    // Cancel at period end rather than immediately

    subscription.status = 'cancelled';
    subscription.cancelledAt = new Date().toISOString();
    subscription.downgradeTo = 'INDIVIDUAL';
    subscription.effectiveDate = subscription.expiresAt; // Downgrade at period end

    subscriptions.set(userId, subscription);

    logger.info(`Subscription scheduled for downgrade: ${userId}`);

    res.json({
      success: true,
      message: 'Subscription will downgrade to Individual at period end',
      effectiveDate: subscription.expiresAt
    });

  } catch (error) {
    logger.error('Downgrade failed:', error);
    res.status(500).json({ error: 'Failed to process downgrade' });
  }
});

/**
 * POST /api/subscriptions/members
 * Add family member to subscription
 */
router.post('/members', async (req, res) => {
  try {
    const { userId, memberProfile, relationship } = req.body;

    const subscription = subscriptions.get(userId);
    if (!subscription) {
      return res.status(404).json({ error: 'No active subscription' });
    }

    if (subscription.tier === 'INDIVIDUAL') {
      return res.status(403).json({ 
        error: 'Family tier required to add members',
        upgradeUrl: '/api/subscriptions/tiers'
      });
    }

    const tierConfig = SUBSCRIPTION_TIERS[subscription.tier];
    const maxMembers = tierConfig.maxMembers;
    const currentMembers = subscription.members.length;

    if (currentMembers >= maxMembers - 1) { // -1 because primary counts
      return res.status(403).json({ 
        error: `Maximum ${maxMembers} members allowed`,
        current: currentMembers + 1,
        max: maxMembers
      });
    }

    // Create member record
    const member = {
      id: `mem_${uuidv4().split('-')[0]}`,
      ...memberProfile,
      relationship,
      addedAt: new Date().toISOString(),
      addedBy: userId,
      permissions: calculateMemberPermissions(relationship, memberProfile.dateOfBirth)
    };

    subscription.members.push(member);
    subscriptions.set(userId, subscription);

    logger.info(`Member added: ${member.id} to ${userId}`);

    res.json({
      success: true,
      member: {
        id: member.id,
        name: `${memberProfile.firstName} ${memberProfile.lastName}`,
        relationship,
        permissions: member.permissions
      },
      remainingSlots: maxMembers - (currentMembers + 2) // +2 for new member + primary
    });

  } catch (error) {
    logger.error('Failed to add member:', error);
    res.status(500).json({ error: 'Failed to add family member' });
  }
});

/**
 * DELETE /api/subscriptions/members/:memberId
 * Remove family member
 */
router.delete('/members/:memberId', async (req, res) => {
  try {
    const { userId } = req.body;
    const { memberId } = req.params;

    const subscription = subscriptions.get(userId);
    if (!subscription) {
      return res.status(404).json({ error: 'No active subscription' });
    }

    const memberIndex = subscription.members.findIndex(m => m.id === memberId);
    if (memberIndex === -1) {
      return res.status(404).json({ error: 'Member not found' });
    }

    // Check if removal requires dual-control (for adult members)
    const member = subscription.members[memberIndex];
    const memberAge = calculateAge(member.dateOfBirth);
    
    if (memberAge >= 18) {
      // In production: Require member consent for removing adults
      // For demo: just log it
      logger.info(`Adult member removal (should require consent): ${memberId}`);
    }

    subscription.members.splice(memberIndex, 1);
    subscriptions.set(userId, subscription);

    logger.info(`Member removed: ${memberId} from ${userId}`);

    res.json({
      success: true,
      message: 'Family member removed',
      remainingSlots: SUBSCRIPTION_TIERS[subscription.tier].maxMembers - (subscription.members.length + 1)
    });

  } catch (error) {
    logger.error('Failed to remove member:', error);
    res.status(500).json({ error: 'Failed to remove family member' });
  }
});

/**
 * GET /api/subscriptions/:userId/usage
 * Get current usage stats
 */
router.get('/:userId/usage', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const subscription = subscriptions.get(userId) || {
      tier: 'INDIVIDUAL',
      limits: SUBSCRIPTION_TIERS.INDIVIDUAL.limits
    };

    const usage = await calculateUsage(userId);
    const limits = subscription.limits;

    res.json({
      usage,
      limits,
      percentages: {
        storage: Math.round((usage.storageMB / limits.storageMB) * 100),
        documents: Math.round((usage.documents / limits.documents) * 100),
        entries: Math.round((usage.historyEntries / limits.historyEntries) * 100),
        sharing: Math.round((usage.sharingLinks / limits.sharingLinks) * 100)
      },
      nearingLimit: {
        storage: usage.storageMB > limits.storageMB * 0.8,
        documents: usage.documents > limits.documents * 0.8
      }
    });

  } catch (error) {
    logger.error('Failed to get usage:', error);
    res.status(500).json({ error: 'Failed to retrieve usage stats' });
  }
});

// Helper functions
function calculateMemberPermissions(relationship, dateOfBirth) {
  const age = calculateAge(dateOfBirth);
  
  if (age < 12) {
    return {
      view: ['parent'],
      edit: ['parent'],
      emergency: ['parent', 'self'],
      share: ['parent']
    };
  } else if (age < 18) {
    return {
      view: ['parent', 'self'],
      edit: ['parent'],
      emergency: ['parent', 'self'],
      share: ['parent']
    };
  } else {
    return {
      view: ['parent', 'self'],
      edit: ['self'],
      emergency: ['parent', 'self'],
      share: ['self']
    };
  }
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
}

async function calculateUsage(userId) {
  // In production: Query actual database
  // For demo: return simulated usage
  return {
    storageMB: 45,
    documents: 8,
    historyEntries: 23,
    sharingLinks: 0,
    familyMembers: 0
  };
}

module.exports = router;
