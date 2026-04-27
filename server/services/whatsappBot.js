/**
 * WhatsApp Business API Bot Service
 * Primary interface for ORIGIN Health (2026)
 * Kenya's "OS" for health data delivery
 */

const axios = require('axios');
const { pool } = require('../config/database');
const { auditLedger } = require('./auditLedger');
const { mfaService } = require('./mfaService');

class WhatsAppBot {
  constructor() {
    // WhatsApp Business API credentials
    this.apiUrl = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    
    // Webhook verification
    this.webhookVerifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  }

  /**
   * Send notification to patient about ready results
   * @param {string} phoneNumber - Format: 254712345678
   * @param {Object} resultData
   */
  async sendResultNotification(phoneNumber, resultData) {
    try {
      const { patientName, testName, labName, upi, secureLink } = resultData;

      const message = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'template',
        template: {
          name: 'origin_result_ready',
          language: { code: 'en' },
          components: [
            {
              type: 'header',
              parameters: [
                { type: 'text', text: patientName }
              ]
            },
            {
              type: 'body',
              parameters: [
                { type: 'text', text: testName },
                { type: 'text', text: labName }
              ]
            },
            {
              type: 'button',
              sub_type: 'url',
              index: 0,
              parameters: [
                { type: 'text', text: secureLink }
              ]
            }
          ]
        }
      };

      await this.sendMessage(message);

      // Log notification
      await auditLedger.logEvent(
        'WHATSAPP_NOTIFICATION_SENT',
        upi,
        phoneNumber,
        { testName, labName },
        'Communication',
        null
      );

    } catch (error) {
      console.error('Error sending WhatsApp notification:', error);
      throw error;
    }
  }

  /**
   * Send MFA challenge (O-Pin request)
   * @param {string} phoneNumber 
   * @param {string} upi 
   * @param {string} action - What the user is trying to access
   */
  async sendMFAChallenge(phoneNumber, upi, action) {
    try {
      const message = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'button',
          header: {
            type: 'text',
            text: '🔐 Security Verification'
          },
          body: {
            text: `To ${action}, please enter your 4-digit O-Pin:\n\nThis ensures only you can access your health data.`
          },
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'enter_pin',
                  title: 'Enter O-Pin'
                }
              },
              {
                type: 'reply',
                reply: {
                  id: 'forgot_pin',
                  title: 'Forgot PIN?'
                }
              }
            ]
          }
        }
      };

      await this.sendMessage(message);

    } catch (error) {
      console.error('Error sending MFA challenge:', error);
      throw error;
    }
  }

  /**
   * Send granular consent request
   * @param {string} phoneNumber 
   * @param {string} upi 
   * @param {Object} requestData
   */
  async sendConsentRequest(phoneNumber, upi, requestData) {
    try {
      const { providerName, providerType, dataRequested } = requestData;

      const message = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'list',
          header: {
            type: 'text',
            text: '🏥 Data Sharing Request'
          },
          body: {
            text: `${providerName} (${providerType}) is requesting access to your health data:\n\n${dataRequested.map(d => `• ${d}`).join('\n')}\n\nSelect what you want to share:`
          },
          footer: {
            text: 'You can revoke access anytime'
          },
          action: {
            button: 'Choose Data to Share',
            sections: [
              {
                title: 'Identity Only',
                rows: [
                  {
                    id: 'consent_identity_only',
                    title: 'Name & ID Only',
                    description: 'Basic verification'
                  }
                ]
              },
              {
                title: 'Specific Results',
                rows: dataRequested.map(item => ({
                  id: `consent_${item.id}`,
                  title: item.name,
                  description: item.type
                }))
              },
              {
                title: 'Full Access',
                rows: [
                  {
                    id: 'consent_full_history',
                    title: 'Complete Medical History',
                    description: 'All available records'
                  }
                ]
              },
              {
                title: 'Deny',
                rows: [
                  {
                    id: 'consent_deny',
                    title: '❌ Deny Access',
                    description: 'Do not share any data'
                  }
                ]
              }
            ]
          }
        }
      };

      await this.sendMessage(message);

      // Log consent request
      await auditLedger.logEvent(
        'CONSENT_REQUESTED',
        upi,
        providerName,
        { dataRequested, via: 'WhatsApp' },
        'Consent',
        null
      );

    } catch (error) {
      console.error('Error sending consent request:', error);
      throw error;
    }
  }

  /**
   * Send time-bound consent duration selection
   * @param {string} phoneNumber 
   * @param {string} upi 
   */
  async sendDurationSelection(phoneNumber, upi) {
    try {
      const message = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: {
            text: 'How long should this access last?'
          },
          action: {
            buttons: [
              {
                type: 'reply',
                reply: { id: 'duration_once', title: 'One-time view' }
              },
              {
                type: 'reply',
                reply: { id: 'duration_24h', title: '24 hours' }
              },
              {
                type: 'reply',
                reply: { id: 'duration_7d', title: '7 days' }
              }
            ]
          }
        }
      };

      await this.sendMessage(message);

    } catch (error) {
      console.error('Error sending duration selection:', error);
      throw error;
    }
  }

  /**
   * Send secure link to view results
   * @param {string} phoneNumber 
   * @param {string} upi 
   * @param {string} secureLink 
   */
  async sendSecureLink(phoneNumber, upi, secureLink) {
    try {
      const message = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'text',
        text: `🔐 Your secure health record is ready:\n\n${secureLink}\n\n⏰ This link expires in 4 hours\n🔒 Do not share with anyone`
      };

      await this.sendMessage(message);

    } catch (error) {
      console.error('Error sending secure link:', error);
      throw error;
    }
  }

  /**
   * Process incoming webhook from WhatsApp
   * @param {Object} body - Webhook payload
   * @returns {Promise<Object>} Response actions
   */
  async processWebhook(body) {
    try {
      const entry = body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const message = value?.messages?.[0];

      if (!message) {
        return { status: 'no_message' };
      }

      const phoneNumber = message.from;
      const messageType = message.type;

      // Get or create user session
      const session = await this.getOrCreateSession(phoneNumber);

      let response = { status: 'processed' };

      switch (messageType) {
        case 'text':
          response = await this.handleTextMessage(phoneNumber, message.text.body, session);
          break;

        case 'interactive':
          response = await this.handleInteractiveMessage(phoneNumber, message.interactive, session);
          break;

        case 'button_reply':
          response = await this.handleButtonReply(phoneNumber, message.button_reply, session);
          break;

        default:
          response = { status: 'unhandled_type', type: messageType };
      }

      return response;

    } catch (error) {
      console.error('Error processing WhatsApp webhook:', error);
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Handle text message
   * @param {string} phoneNumber 
   * @param {string} text 
   * @param {Object} session 
   */
  async handleTextMessage(phoneNumber, text, session) {
    const lowerText = text.toLowerCase().trim();

    // Check if it's a PIN entry (4 digits)
    if (/^\d{4}$/.test(text)) {
      return this.handlePinEntry(phoneNumber, text, session);
    }

    // Command handling
    switch (lowerText) {
      case 'menu':
      case 'start':
      case 'help':
        return this.sendMainMenu(phoneNumber);

      case 'id':
      case 'my id':
        return this.sendHealthID(phoneNumber, session);

      case 'results':
      case 'my results':
        return this.sendRecentResults(phoneNumber, session);

      case 'share':
        return this.initiateSharing(phoneNumber, session);

      default:
        return this.sendHelpMessage(phoneNumber);
    }
  }

  /**
   * Handle PIN entry
   * @param {string} phoneNumber 
   * @param {string} pin 
   * @param {Object} session 
   */
  async handlePinEntry(phoneNumber, pin, session) {
    try {
      if (!session.pendingAction) {
        return this.sendMessage({
          to: phoneNumber,
          type: 'text',
          text: 'No pending action found. Type "menu" to see options.'
        });
      }

      // Verify PIN
      const isValid = await mfaService.verifyPin(
        pin,
        session.pinHash,
        session.upi,
        phoneNumber
      );

      if (!isValid) {
        const remainingAttempts = 3 - (session.failedAttempts || 0);
        
        return this.sendMessage({
          to: phoneNumber,
          type: 'text',
          text: remainingAttempts > 0
            ? `❌ Incorrect PIN. ${remainingAttempts} attempts remaining.`
            : `🔒 Account locked for 1 hour due to too many failed attempts.`
        });
      }

      // Create MFA session
      const mfaSession = await mfaService.createSession(
        session.upi,
        phoneNumber,
        'whatsapp'
      );

      // Store session token
      await this.updateSession(phoneNumber, {
        mfaToken: mfaSession.sessionToken,
        mfaExpiresAt: mfaSession.expiresAt,
        failedAttempts: 0
      });

      // Execute pending action
      return this.executePendingAction(phoneNumber, session.pendingAction, session);

    } catch (error) {
      console.error('Error handling PIN entry:', error);
      return this.sendMessage({
        to: phoneNumber,
        type: 'text',
        text: 'Security verification failed. Please try again later.'
      });
    }
  }

  /**
   * Send main menu
   * @param {string} phoneNumber 
   */
  async sendMainMenu(phoneNumber) {
    const message = {
      messaging_product: 'whatsapp',
      to: phoneNumber,
      type: 'interactive',
      interactive: {
        type: 'list',
        header: {
          type: 'text',
          text: '🏥 ORIGIN Health Identity'
        },
        body: {
          text: 'Welcome to your Universal Health Platform. What would you like to do?'
        },
        action: {
          button: 'Select Option',
          sections: [
            {
              title: 'My Health',
              rows: [
                { id: 'menu_id', title: '🆔 My Health ID' },
                { id: 'menu_results', title: '📋 View Results' },
                { id: 'menu_history', title: '📈 Health Timeline' }
              ]
            },
            {
              title: 'Share & Access',
              rows: [
                { id: 'menu_share', title: '🔐 Share with Doctor' },
                { id: 'menu_access', title: '🔑 Manage Access' }
              ]
            },
            {
              title: 'Settings',
              rows: [
                { id: 'menu_pin', title: '🔢 Change PIN' },
                { id: 'menu_help', title: '❓ Help' }
              ]
            }
          ]
        }
      }
    };

    return this.sendMessage(message);
  }

  /**
   * Get or create user session
   * @param {string} phoneNumber 
   * @returns {Promise<Object>} Session data
   */
  async getOrCreateSession(phoneNumber) {
    try {
      const result = await pool.query(
        `SELECT 
          upi,
          session_data,
          created_at,
          updated_at
        FROM whatsapp_sessions 
        WHERE phone_number = $1`,
        [phoneNumber]
      );

      if (result.rows.length > 0) {
        return {
          upi: result.rows[0].upi,
          ...result.rows[0].session_data
        };
      }

      // Create new session
      await pool.query(
        `INSERT INTO whatsapp_sessions (phone_number, session_data, created_at)
        VALUES ($1, $2, NOW())`,
        [phoneNumber, JSON.stringify({})]
      );

      return {};

    } catch (error) {
      console.error('Error getting session:', error);
      return {};
    }
  }

  /**
   * Update session data
   * @param {string} phoneNumber 
   * @param {Object} updates 
   */
  async updateSession(phoneNumber, updates) {
    try {
      const current = await this.getOrCreateSession(phoneNumber);
      const merged = { ...current, ...updates };

      await pool.query(
        `UPDATE whatsapp_sessions 
        SET session_data = $1, updated_at = NOW()
        WHERE phone_number = $2`,
        [JSON.stringify(merged), phoneNumber]
      );

    } catch (error) {
      console.error('Error updating session:', error);
    }
  }

  /**
   * Send message via WhatsApp Business API
   * @param {Object} message 
   */
  async sendMessage(message) {
    try {
      const response = await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        message,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;

    } catch (error) {
      console.error('Error sending WhatsApp message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Verify webhook signature (security)
   * @param {string} signature - X-Hub-Signature-256 header
   * @param {string} body - Raw request body
   * @returns {boolean} Valid or not
   */
  verifyWebhookSignature(signature, body) {
    try {
      if (!signature) return false;

      const expectedSignature = crypto
        .createHmac('sha256', this.appSecret)
        .update(body)
        .digest('hex');

      return signature === `sha256=${expectedSignature}`;

    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }
}

// Export singleton
const whatsappBot = new WhatsAppBot();

module.exports = { WhatsAppBot, whatsappBot };
