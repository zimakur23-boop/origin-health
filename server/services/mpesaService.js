/**
 * M-Pesa Daraja 3.0 Service
 * STK Push payments with X-Mpesa-Signature verification
 * 2026 Security Enhanced Version
 */

const axios = require('axios');
const crypto = require('crypto');
const { pool } = require('../config/database');
const { auditLedger } = require('./auditLedger');

class MpesaService {
  constructor() {
    this.baseURL = process.env.MPESA_ENV === 'production' 
      ? 'https://api.safaricom.et/mpesa/v1'  // 2026 production endpoint
      : 'https://sandbox.safaricom.et/mpesa/v1';
    
    this.consumerKey = process.env.MPESA_CONSUMER_KEY;
    this.consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    this.passkey = process.env.MPESA_PASSKEY;
    this.shortcode = process.env.MPESA_SHORTCODE;
    
    // M-Pesa Public Key for signature verification (2026 requirement)
    this.mpesaPublicKey = process.env.MPESA_PUBLIC_KEY || this.getDefaultPublicKey();
  }

  /**
   * Get OAuth token from Daraja
   * @returns {Promise<string>} Access token
   */
  async getAccessToken() {
    try {
      const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
      
      const response = await axios.get(`${this.baseURL}/oauth/token`, {
        headers: {
          'Authorization': `Basic ${auth}`
        }
      });
      
      return response.data.access_token;
      
    } catch (error) {
      console.error('Error getting M-Pesa access token:', error.response?.data || error.message);
      throw new Error('Failed to authenticate with M-Pesa');
    }
  }

  /**
   * Initiate STK Push (Pay via M-Pesa popup)
   * @param {Object} paymentData
   * @returns {Promise<Object>} STK push response
   */
  async initiateSTKPush(paymentData) {
    try {
      const {
        phoneNumber,      // Format: 254712345678
        amount,           // Amount in KES
        accountReference, // e.g., "VERIFICATION-001"
        transactionDesc,  // e.g., "Health ID Verification"
        patientUPI,       // For audit logging
        callbackUrl       // Your callback endpoint
      } = paymentData;

      // Get access token
      const accessToken = await this.getAccessToken();

      // Generate timestamp
      const timestamp = this.generateTimestamp();

      // Generate password
      const password = this.generatePassword(timestamp);

      // Build request payload
      const payload = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.ceil(amount), // Round up to nearest shilling
        PartyA: phoneNumber,
        PartyB: this.shortcode,
        PhoneNumber: phoneNumber,
        CallBackURL: callbackUrl,
        AccountReference: accountReference.substring(0, 12), // Max 12 chars
        TransactionDesc: transactionDesc.substring(0, 13)    // Max 13 chars
      };

      // Make request
      const response = await axios.post(
        `${this.baseURL}/stkpush/v3/processrequest`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Log transaction initiation
      await auditLedger.logEvent(
        'PAYMENT_INITIATED',
        patientUPI,
        phoneNumber,
        {
          amount,
          accountReference,
          checkoutRequestId: response.data.CheckoutRequestID,
          merchantRequestId: response.data.MerchantRequestID
        },
        'Payment',
        response.data.CheckoutRequestID
      );

      // Store pending transaction
      await pool.query(
        `INSERT INTO mpesa_transactions (
          checkout_request_id,
          merchant_request_id,
          patient_upi,
          phone_number,
          amount,
          account_reference,
          status,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 'pending', NOW())`,
        [
          response.data.CheckoutRequestID,
          response.data.MerchantRequestID,
          patientUPI,
          phoneNumber,
          amount,
          accountReference
        ]
      );

      return {
        success: true,
        checkoutRequestId: response.data.CheckoutRequestID,
        merchantRequestId: response.data.MerchantRequestID,
        responseCode: response.data.ResponseCode,
        responseDescription: response.data.ResponseDescription,
        customerMessage: response.data.CustomerMessage
      };

    } catch (error) {
      console.error('Error initiating STK Push:', error.response?.data || error.message);
      
      // Log failure
      await auditLedger.logEvent(
        'PAYMENT_FAILED',
        patientUPI,
        phoneNumber,
        {
          amount,
          accountReference,
          error: error.response?.data || error.message
        },
        'Payment',
        null
      );

      throw new Error(`STK Push failed: ${error.response?.data?.errorMessage || error.message}`);
    }
  }

  /**
   * Verify M-Pesa callback signature (Daraja 3.0 Security)
   * @param {Object} headers - Request headers
   * @param {Object} body - Request body
   * @returns {boolean} Signature valid or not
   */
  verifyCallbackSignature(headers, body) {
    try {
      // Get signature from header (2026 format)
      const signature = headers['x-mpesa-signature'] || headers['X-Mpesa-Signature'];
      
      if (!signature) {
        console.error('Missing X-Mpesa-Signature header');
        return false;
      }

      // Get timestamp from header
      const timestamp = headers['x-mpesa-timestamp'] || headers['X-Mpesa-Timestamp'];
      
      if (!timestamp) {
        console.error('Missing X-Mpesa-Timestamp header');
        return false;
      }

      // Check timestamp freshness (prevent replay attacks)
      const requestTime = new Date(timestamp);
      const now = new Date();
      const diffMinutes = (now - requestTime) / (1000 * 60);
      
      if (diffMinutes > 5) {
        console.error('Request timestamp too old, possible replay attack');
        return false;
      }

      // Build signed content (body + timestamp)
      const content = JSON.stringify(body) + timestamp;

      // Verify signature using M-Pesa public key
      const verify = crypto.createVerify('RSA-SHA256');
      verify.update(content);
      verify.end();

      const isValid = verify.verify(this.mpesaPublicKey, signature, 'base64');

      if (!isValid) {
        console.error('Invalid X-Mpesa-Signature');
      }

      return isValid;

    } catch (error) {
      console.error('Error verifying callback signature:', error);
      return false;
    }
  }

  /**
   * Process M-Pesa callback
   * @param {Object} headers - Request headers
   * @param {Object} body - Callback body
   * @returns {Promise<Object>} Processing result
   */
  async processCallback(headers, body) {
    try {
      // Verify signature (2026 requirement)
      const isSignatureValid = this.verifyCallbackSignature(headers, body);
      
      if (!isSignatureValid) {
        // Log security event
        await auditLedger.logEvent(
          'SECURITY_ALERT',
          body.Body?.stkCallback?.MerchantRequestID || 'unknown',
          'external',
          {
            alertType: 'INVALID_CALLBACK_SIGNATURE',
            ip: headers['x-forwarded-for'] || 'unknown',
            body: JSON.stringify(body)
          },
          'Payment',
          body.Body?.stkCallback?.CheckoutRequestID
        );

        throw new Error('Invalid callback signature - possible spoofing attempt');
      }

      const callback = body.Body?.stkCallback;

      if (!callback) {
        throw new Error('Invalid callback format');
      }

      const {
        CheckoutRequestID,
        MerchantRequestID,
        ResultCode,
        ResultDesc,
        CallbackMetadata
      } = callback;

      // Extract metadata
      let receiptNumber = null;
      let transactionDate = null;
      let phoneNumber = null;
      let amount = null;

      if (CallbackMetadata?.Item) {
        CallbackMetadata.Item.forEach(item => {
          switch (item.Name) {
            case 'MpesaReceiptNumber':
              receiptNumber = item.Value;
              break;
            case 'TransactionDate':
              transactionDate = item.Value;
              break;
            case 'PhoneNumber':
              phoneNumber = item.Value;
              break;
            case 'Amount':
              amount = item.Value;
              break;
          }
        });
      }

      // Determine status
      const status = ResultCode === 0 ? 'completed' : 'failed';
      const resultDescription = ResultDesc;

      // Update transaction in database
      await pool.query(
        `UPDATE mpesa_transactions 
        SET status = $1,
            result_code = $2,
            result_description = $3,
            mpesa_receipt_number = $4,
            transaction_date = $5,
            phone_number = $6,
            amount_paid = $7,
            callback_received_at = NOW(),
            verified = true
        WHERE checkout_request_id = $8`,
        [
          status,
          ResultCode,
          resultDescription,
          receiptNumber,
          transactionDate,
          phoneNumber,
          amount,
          CheckoutRequestID
        ]
      );

      // Get patient UPI for audit
      const txResult = await pool.query(
        'SELECT patient_upi FROM mpesa_transactions WHERE checkout_request_id = $1',
        [CheckoutRequestID]
      );

      const patientUPI = txResult.rows[0]?.patient_upi || 'unknown';

      // Log result
      await auditLedger.logEvent(
        status === 'completed' ? 'PAYMENT_COMPLETED' : 'PAYMENT_FAILED',
        patientUPI,
        phoneNumber,
        {
          checkoutRequestId: CheckoutRequestID,
          merchantRequestId: MerchantRequestID,
          resultCode: ResultCode,
          resultDescription,
          receiptNumber,
          amount,
          signatureVerified: true
        },
        'Payment',
        CheckoutRequestID
      );

      return {
        success: status === 'completed',
        checkoutRequestId: CheckoutRequestID,
        resultCode: ResultCode,
        resultDescription,
        receiptNumber,
        amount,
        patientUPI
      };

    } catch (error) {
      console.error('Error processing M-Pesa callback:', error);
      throw error;
    }
  }

  /**
   * Check transaction status
   * @param {string} checkoutRequestId 
   * @returns {Promise<Object>} Transaction status
   */
  async checkTransactionStatus(checkoutRequestId) {
    try {
      const result = await pool.query(
        `SELECT 
          status,
          result_code,
          result_description,
          mpesa_receipt_number,
          amount,
          created_at,
          callback_received_at
        FROM mpesa_transactions 
        WHERE checkout_request_id = $1`,
        [checkoutRequestId]
      );

      if (result.rows.length === 0) {
        return { found: false };
      }

      const tx = result.rows[0];

      return {
        found: true,
        status: tx.status,
        resultCode: tx.result_code,
        resultDescription: tx.result_description,
        receiptNumber: tx.mpesa_receipt_number,
        amount: tx.amount,
        createdAt: tx.created_at,
        callbackReceivedAt: tx.callback_received_at
      };

    } catch (error) {
      console.error('Error checking transaction status:', error);
      throw error;
    }
  }

  /**
   * Generate timestamp in M-Pesa format (YYYYMMDDHHMMSS)
   * @returns {string} Timestamp
   */
  generateTimestamp() {
    const now = new Date();
    return now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
  }

  /**
   * Generate password for STK push
   * @param {string} timestamp 
   * @returns {string} Base64 encoded password
   */
  generatePassword(timestamp) {
    const passwordString = `${this.shortcode}${this.passkey}${timestamp}`;
    return Buffer.from(passwordString).toString('base64');
  }

  /**
   * Get default M-Pesa public key (sandbox)
   * In production, load from secure storage or environment
   * @returns {string} Public key PEM
   */
  getDefaultPublicKey() {
    // This is a placeholder - in production, use actual M-Pesa public key
    // Download from: https://developer.safaricom.co.ke/keys
    return `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...
-----END PUBLIC KEY-----`;
  }

  /**
   * Retry failed transaction query (for reconciliation)
   * @param {string} checkoutRequestId 
   */
  async queryTransactionStatus(checkoutRequestId) {
    try {
      const accessToken = await this.getAccessToken();

      const response = await axios.post(
        `${this.baseURL}/stkpushquery/v1/query`,
        {
          BusinessShortCode: this.shortcode,
          Password: this.generatePassword(this.generateTimestamp()),
          Timestamp: this.generateTimestamp(),
          CheckoutRequestID: checkoutRequestId
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;

    } catch (error) {
      console.error('Error querying transaction:', error.response?.data || error.message);
      throw error;
    }
  }
}

// Export singleton
const mpesaService = new MpesaService();

module.exports = { MpesaService, mpesaService };
