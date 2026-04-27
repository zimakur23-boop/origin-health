/**
 * Webhook Handlers
 * Receive payment confirmations and external system events
 */

const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { logger } = require('../utils/logger');

// Stripe webhook secret
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

/**
 * POST /api/webhooks/stripe
 * Handle Stripe payment events
 */
router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    let event;

    // Verify webhook signature
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      logger.error('Stripe webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    logger.info(`Stripe webhook received: ${event.type}`);

    // Handle event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        await handlePaymentSuccess({
          provider: 'stripe',
          transactionId: session.client_reference_id,
          sessionId: session.id,
          amount: session.amount_total / 100,
          currency: session.currency,
          customerEmail: session.customer_email,
          metadata: session.metadata
        });
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object;
        await handleSubscriptionRenewal({
          provider: 'stripe',
          subscriptionId: invoice.subscription,
          customerId: invoice.customer,
          amount: invoice.amount_paid / 100,
          periodEnd: new Date(invoice.period_end * 1000).toISOString()
        });
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await handlePaymentFailure({
          provider: 'stripe',
          subscriptionId: invoice.subscription,
          customerId: invoice.customer,
          attemptCount: invoice.attempt_count
        });
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        await handleSubscriptionCancelled({
          provider: 'stripe',
          subscriptionId: subscription.id,
          customerId: subscription.customer,
          cancelAt: new Date(subscription.canceled_at * 1000).toISOString()
        });
        break;
      }

      default:
        logger.info(`Unhandled Stripe event type: ${event.type}`);
    }

    res.json({ received: true });

  } catch (error) {
    logger.error('Stripe webhook processing failed:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

/**
 * POST /api/webhooks/mpesa
 * Handle M-Pesa payment callbacks
 */
router.post('/mpesa', async (req, res) => {
  try {
    const callback = req.body;

    logger.info('M-Pesa callback received', { 
      resultCode: callback.Body?.stkCallback?.ResultCode 
    });

    const resultCode = callback.Body?.stkCallback?.ResultCode;
    const checkoutRequestId = callback.Body?.stkCallback?.CheckoutRequestID;
    const metadata = callback.Body?.stkCallback?.CallbackMetadata?.Item || [];

    // Extract metadata
    const amount = metadata.find(item => item.Name === 'Amount')?.Value;
    const mpesaReceipt = metadata.find(item => item.Name === 'MpesaReceiptNumber')?.Value;
    const phone = metadata.find(item => item.Name === 'PhoneNumber')?.Value;

    if (resultCode === 0) {
      // Payment successful
      await handlePaymentSuccess({
        provider: 'mpesa',
        checkoutRequestId,
        amount,
        receiptNumber: mpesaReceipt,
        phoneNumber: phone,
        raw: callback
      });
    } else {
      // Payment failed
      await handlePaymentFailure({
        provider: 'mpesa',
        checkoutRequestId,
        resultCode,
        resultDesc: callback.Body?.stkCallback?.ResultDesc
      });
    }

    // Always respond to M-Pesa
    res.json({
      ResponseCode: '0',
      ResponseDesc: 'Success'
    });

  } catch (error) {
    logger.error('M-Pesa webhook processing failed:', error);
    res.json({
      ResponseCode: '0',
      ResponseDesc: 'Success'
    });
  }
});

/**
 * POST /api/webhooks/paypal
 * Handle PayPal payment events
 */
router.post('/paypal', async (req, res) => {
  try {
    const event = req.body;

    logger.info(`PayPal webhook received: ${event.event_type}`);

    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        await handlePaymentSuccess({
          provider: 'paypal',
          orderId: event.resource.id,
          amount: event.resource.amount.value,
          currency: event.resource.amount.currency_code,
          payerEmail: event.resource.payer?.email_address
        });
        break;

      case 'PAYMENT.CAPTURE.DENIED':
        await handlePaymentFailure({
          provider: 'paypal',
          orderId: event.resource.id,
          reason: event.resource.status_details?.reason
        });
        break;

      default:
        logger.info(`Unhandled PayPal event type: ${event.event_type}`);
    }

    res.sendStatus(200);

  } catch (error) {
    logger.error('PayPal webhook processing failed:', error);
    res.sendStatus(200);
  }
});

// Helper functions
async function handlePaymentSuccess({
  provider,
  transactionId,
  amount,
  currency,
  customerEmail,
  metadata,
  ...extra
}) {
  logger.info(`Payment success: ${provider} | ${transactionId} | ${amount} ${currency}`);

  // In production:
  // 1. Update transaction status in database
  // 2. Activate subscription if applicable
  // 3. Send confirmation email
  // 4. Log to audit trail
  // 5. Notify user via push notification

  const userId = metadata?.user_id || extra.checkoutRequestId;

  if (userId) {
    // Update subscription
    await activateSubscription(userId, {
      provider,
      transactionId,
      amount,
      currency,
      activatedAt: new Date().toISOString()
    });
  }
}

async function handlePaymentFailure({
  provider,
  transactionId,
  reason,
  attemptCount,
  ...extra
}) {
  logger.warn(`Payment failed: ${provider} | ${transactionId} | ${reason}`);

  // In production:
  // 1. Update transaction status
  // 2. Send failure notification to user
  // 3. Schedule retry if appropriate
  // 4. Log to audit trail
}

async function handleSubscriptionRenewal({
  provider,
  subscriptionId,
  amount,
  periodEnd
}) {
  logger.info(`Subscription renewed: ${subscriptionId} | ${amount} | until ${periodEnd}`);

  // In production:
  // 1. Update subscription period
  // 2. Send renewal confirmation
  // 3. Update audit log
}

async function handleSubscriptionCancelled({
  provider,
  subscriptionId,
  cancelAt
}) {
  logger.info(`Subscription cancelled: ${subscriptionId} | effective ${cancelAt}`);

  // In production:
  // 1. Mark subscription for cancellation at period end
  // 2. Send confirmation
  // 3. Offer win-back discount
}

async function activateSubscription(userId, paymentDetails) {
  // In production: Update database
  logger.info(`Subscription activated for user: ${userId}`);
}

module.exports = router;
