/**
 * Payment Orchestration Layer
 * Routes payments to correct provider based on region
 * Supports: M-Pesa (Africa), Stripe (Global), PayPal (Global)
 */

const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const axios = require('axios');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

// Payment providers configuration
const PROVIDERS = {
  MPESA: 'mpesa',
  STRIPE: 'stripe',
  PAYPAL: 'paypal',
  WISE: 'wise'
};

// Region-based provider selection
const getProviderForRegion = (country) => {
  const regionMap = {
    // M-Pesa countries
    'KE': PROVIDERS.MPESA, // Kenya
    'TZ': PROVIDERS.MPESA, // Tanzania
    'UG': PROVIDERS.MPESA, // Uganda
    'RW': PROVIDERS.MPESA, // Rwanda
    'GH': PROVIDERS.MPESA, // Ghana
    
    // Stripe primary countries
    'US': PROVIDERS.STRIPE,
    'CA': PROVIDERS.STRIPE,
    'GB': PROVIDERS.STRIPE,
    'AU': PROVIDERS.STRIPE,
    'DE': PROVIDERS.STRIPE,
    'FR': PROVIDERS.STRIPE,
    'NL': PROVIDERS.STRIPE,
    'SG': PROVIDERS.STRIPE,
    'JP': PROVIDERS.STRIPE,
    
    // Default fallback
    'DEFAULT': PROVIDERS.PAYPAL
  };
  
  return regionMap[country] || regionMap['DEFAULT'];
};

// Detect country from IP or user profile
const detectCountry = (req) => {
  // In production: use GeoIP or user profile
  // For demo: check header or default to Kenya
  return req.headers['x-user-country'] || 'KE';
};

/**
 * POST /api/payments/initiate
 * Initiate payment with automatic provider routing
 */
router.post('/initiate', async (req, res) => {
  try {
    const { 
      amount, 
      currency = 'USD', 
      plan = 'family', 
      userId,
      phoneNumber, // Required for M-Pesa
      email,
      returnUrl 
    } = req.body;

    // Validation
    if (!amount || !userId) {
      return res.status(400).json({ 
        error: 'Missing required fields: amount, userId' 
      });
    }

    const country = detectCountry(req);
    const provider = getProviderForRegion(country);
    
    logger.info(`Payment initiated: ${provider} | ${country} | ${amount} ${currency}`);

    // Generate transaction ID
    const transactionId = `OR-${uuidv4().split('-')[0].toUpperCase()}`;

    let paymentResult;

    switch (provider) {
      case PROVIDERS.MPESA:
        if (!phoneNumber) {
          return res.status(400).json({ 
            error: 'Phone number required for M-Pesa payments' 
          });
        }
        paymentResult = await initiateMpesaPayment({
          transactionId,
          amount,
          phoneNumber,
          userId,
          plan
        });
        break;

      case PROVIDERS.STRIPE:
        paymentResult = await initiateStripePayment({
          transactionId,
          amount,
          currency,
          userId,
          plan,
          email,
          returnUrl
        });
        break;

      case PROVIDERS.PAYPAL:
        paymentResult = await initiatePayPalPayment({
          transactionId,
          amount,
          currency,
          userId,
          plan,
          returnUrl
        });
        break;

      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Store transaction in database (in production)
    await storeTransaction({
      transactionId,
      userId,
      provider,
      amount,
      currency,
      plan,
      status: 'pending',
      country,
      createdAt: new Date().toISOString()
    });

    res.json({
      success: true,
      transactionId,
      provider,
      ...paymentResult
    });

  } catch (error) {
    logger.error('Payment initiation failed:', error);
    res.status(500).json({ 
      error: 'Payment initiation failed',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * M-Pesa STK Push Integration (Simulated)
 * In production: Use Safaricom Daraja API
 */
async function initiateMpesaPayment({ transactionId, amount, phoneNumber, userId, plan }) {
  // Format phone number (remove + and country code if present)
  const formattedPhone = phoneNumber.replace(/\D/g, '').replace(/^0/, '254');
  
  logger.info(`Initiating M-Pesa STK push to ${formattedPhone}`);

  // In production, this would call Safaricom Daraja API
  // For demo, simulate STK push
  
  /*
  Production code:
  const darajaResponse = await axios.post(
    'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
    {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: generateMpesaPassword(),
      Timestamp: generateMpesaTimestamp(),
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: formattedPhone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: formattedPhone,
      CallBackURL: `${process.env.API_URL}/api/webhooks/mpesa`,
      AccountReference: transactionId,
      TransactionDesc: `ORIGIN ${plan} plan`
    },
    {
      headers: {
        Authorization: `Bearer ${await getMpesaAccessToken()}`
      }
    }
  );
  */

  // Simulate successful initiation
  return {
    method: 'mpesa',
    status: 'pending',
    message: 'STK push sent to your phone',
    phoneNumber: formattedPhone.slice(-4).padStart(formattedPhone.length, '*'), // Masked
    instructions: 'Check your phone and enter M-Pesa PIN to complete payment',
    checkoutRequestId: `REQ-${Date.now()}`,
    estimatedCompletion: '30 seconds'
  };
}

/**
 * Stripe Checkout Integration
 */
async function initiateStripePayment({ transactionId, amount, currency, userId, plan, email, returnUrl }) {
  try {
    // Convert amount to cents/smallest currency unit
    const amountInCents = Math.round(amount * 100);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: `ORIGIN ${plan.toUpperCase()} Plan`,
            description: 'Medical identity system subscription'
          },
          unit_amount: amountInCents,
          recurring: plan === 'family' ? { interval: 'month' } : undefined
        },
        quantity: 1
      }],
      mode: plan === 'family' ? 'subscription' : 'payment',
      success_url: `${returnUrl || process.env.FRONTEND_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnUrl || process.env.FRONTEND_URL}/payment/cancel`,
      client_reference_id: transactionId,
      customer_email: email,
      metadata: {
        origin_transaction_id: transactionId,
        user_id: userId,
        plan: plan
      }
    });

    return {
      method: 'stripe',
      status: 'pending',
      redirectUrl: session.url,
      sessionId: session.id
    };

  } catch (error) {
    logger.error('Stripe payment failed:', error);
    throw new Error('Stripe checkout creation failed');
  }
}

/**
 * PayPal Order Integration (Simulated)
 * In production: Use PayPal SDK
 */
async function initiatePayPalPayment({ transactionId, amount, currency, userId, plan, returnUrl }) {
  // In production: Create PayPal order via SDK
  // For demo: simulate PayPal flow

  logger.info(`Initiating PayPal payment for ${transactionId}`);

  return {
    method: 'paypal',
    status: 'pending',
    redirectUrl: `https://www.paypal.com/checkoutnow?token=DEMO-${transactionId}`,
    message: 'Redirecting to PayPal...',
    orderId: `PAYPAL-${uuidv4().split('-')[0].toUpperCase()}`
  };
}

/**
 * GET /api/payments/status/:transactionId
 * Check payment status
 */
router.get('/status/:transactionId', async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    // In production: Query database
    const transaction = await getTransaction(transactionId);
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({
      transactionId,
      status: transaction.status,
      provider: transaction.provider,
      amount: transaction.amount,
      currency: transaction.currency,
      plan: transaction.plan,
      createdAt: transaction.createdAt,
      completedAt: transaction.completedAt
    });

  } catch (error) {
    logger.error('Status check failed:', error);
    res.status(500).json({ error: 'Failed to check payment status' });
  }
});

/**
 * POST /api/payments/providers
 * Get available payment providers for user's region
 */
router.post('/providers', async (req, res) => {
  try {
    const { country } = req.body;
    const detectedCountry = country || detectCountry(req);
    
    const availableProviders = [];
    
    // M-Pesa available in specific countries
    if (['KE', 'TZ', 'UG', 'RW', 'GH'].includes(detectedCountry)) {
      availableProviders.push({
        id: 'mpesa',
        name: 'M-Pesa',
        description: 'Pay with mobile money',
        icon: 'mpesa',
        requiresPhone: true
      });
    }
    
    // Stripe is global
    availableProviders.push({
      id: 'stripe',
      name: 'Credit/Debit Card',
      description: 'Visa, Mastercard, etc.',
      icon: 'card',
      requiresPhone: false
    });
    
    // PayPal as fallback
    availableProviders.push({
      id: 'paypal',
      name: 'PayPal',
      description: 'Pay with your PayPal account',
      icon: 'paypal',
      requiresPhone: false
    });

    res.json({
      country: detectedCountry,
      providers: availableProviders,
      recommended: availableProviders[0]?.id
    });

  } catch (error) {
    logger.error('Provider check failed:', error);
    res.status(500).json({ error: 'Failed to get payment providers' });
  }
});

// Helper functions (placeholders for production)
async function storeTransaction(transaction) {
  // In production: Save to database
  logger.info('Transaction stored:', transaction.transactionId);
}

async function getTransaction(transactionId) {
  // In production: Query database
  return {
    transactionId,
    status: 'pending',
    provider: 'mpesa',
    amount: 9.99,
    currency: 'USD',
    plan: 'family',
    createdAt: new Date().toISOString()
  };
}

module.exports = router;
