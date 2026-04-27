/**
 * Session Tracking Service
 * Implements cross-device session tracking infrastructure (Alex Becker's "Print Tracking")
 * 
 * Core Concepts:
 * - Device fingerprinting for consistent identification
 * - Cross-device attribution using email + tracking IDs
 * - Session linking across multiple touchpoints
 * - Data backup and recovery using email
 */

const SESSION_STORAGE_KEY = 'origin_session_data';
const TRACKING_KEY = 'origin_tracking_id';
const DEVICE_FINGERPRINT_KEY = 'origin_device_fingerprint';
const SESSION_HISTORY_KEY = 'origin_session_history';

class SessionTrackingService {
  constructor() {
    this.deviceFingerprint = this._getOrCreateFingerprint();
    this.sessionId = this._generateSessionId();
    this.trackingId = this._getOrCreateTrackingId();
    this.sessionStartTime = new Date().toISOString();
    this.touchpoints = [];
    
    this._initializeSession();
  }

  /**
   * Generate or retrieve a consistent device fingerprint
   * Combines multiple browser characteristics for unique identification
   */
  _getOrCreateFingerprint() {
    const existing = localStorage.getItem(DEVICE_FINGERPRINT_KEY);
    if (existing) return existing;

    // Create device fingerprint from browser characteristics
    const fingerprint = this._generateDeviceFingerprint();
    localStorage.setItem(DEVICE_FINGERPRINT_KEY, fingerprint);
    return fingerprint;
  }

  _generateDeviceFingerprint() {
    const components = [
      navigator.userAgent,
      navigator.language,
      navigator.platform,
      window.screen.width + 'x' + window.screen.height,
      window.screen.colorDepth,
      new Date().getTimezoneOffset(),
      !!window.sessionStorage,
      !!window.localStorage,
      navigator.hardwareConcurrency || 'unknown',
      navigator.deviceMemory || 'unknown'
    ];

    // Simple hash function
    const str = components.join('|');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return 'FP-' + Math.abs(hash).toString(36).toUpperCase();
  }

  /**
   * Generate unique tracking ID for this session
   */
  _generateSessionId() {
    return 'SES-' + Date.now().toString(36).toUpperCase() + '-' + 
           Math.random().toString(36).substr(2, 5).toUpperCase();
  }

  /**
   * Get or create persistent tracking ID
   * This ID persists across sessions for the same device
   */
  _getOrCreateTrackingId() {
    const existing = localStorage.getItem(TRACKING_KEY);
    if (existing) return existing;

    const trackingId = 'TRK-' + Date.now().toString(36).toUpperCase() + '-' +
                        this.deviceFingerprint.slice(-6);
    localStorage.setItem(TRACKING_KEY, trackingId);
    return trackingId;
  }

  /**
   * Initialize session tracking
   */
  _initializeSession() {
    const sessionData = {
      sessionId: this.sessionId,
      trackingId: this.trackingId,
      deviceFingerprint: this.deviceFingerprint,
      sessionStart: this.sessionStartTime,
      lastActivity: this.sessionStartTime,
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      screenSize: `${window.screen.width}x${window.screen.height}`,
      touchpoints: []
    };

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
    this._recordSessionHistory(sessionData);
  }

  /**
   * Record session in history for cross-device tracking
   */
  _recordSessionHistory(sessionData) {
    const history = JSON.parse(localStorage.getItem(SESSION_HISTORY_KEY) || '[]');
    history.push({
      sessionId: sessionData.sessionId,
      trackingId: sessionData.trackingId,
      deviceFingerprint: sessionData.deviceFingerprint,
      sessionStart: sessionData.sessionStart,
      deviceInfo: {
        platform: sessionData.platform,
        screenSize: sessionData.screenSize
      }
    });
    
    // Keep last 10 sessions
    if (history.length > 10) {
      history.shift();
    }
    
    localStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(history));
  }

  /**
   * Record a touchpoint/event in the session
   * @param {string} type - Event type (e.g., 'page_view', 'payment', 'login')
   * @param {object} data - Event data
   * @param {string} email - Optional email for cross-device linking
   */
  recordTouchpoint(type, data = {}, email = null) {
    const touchpoint = {
      id: `TP-${Date.now().toString(36).toUpperCase()}`,
      type,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
      trackingId: this.trackingId,
      deviceFingerprint: this.deviceFingerprint,
      data,
      email // For cross-device attribution
    };

    this.touchpoints.push(touchpoint);

    // Update session data
    const sessionData = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    sessionData.touchpoints.push(touchpoint);
    sessionData.lastActivity = touchpoint.timestamp;
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));

    // If email provided, store for cross-device tracking
    if (email) {
      this._linkEmailToTracking(email, touchpoint);
    }

    return touchpoint;
  }

  /**
   * Link email to tracking ID for cross-device attribution
   */
  _linkEmailToTracking(email, touchpoint) {
    const emailKey = `origin_email_tracking_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    const existingData = JSON.parse(localStorage.getItem(emailKey) || '{}');
    
    const linkedData = {
      email,
      trackingId: this.trackingId,
      deviceFingerprint: this.deviceFingerprint,
      firstSeen: existingData.firstSeen || touchpoint.timestamp,
      lastSeen: touchpoint.timestamp,
      touchpointCount: (existingData.touchpointCount || 0) + 1,
      sessions: [...(existingData.sessions || []), this.sessionId],
      devices: [...new Set([...(existingData.devices || []), this.deviceFingerprint])],
      paymentTrackingIds: [...(existingData.paymentTrackingIds || [])]
    };

    localStorage.setItem(emailKey, JSON.stringify(linkedData));
    localStorage.setItem('origin_backup_email', email);

    // Store reverse lookup
    localStorage.setItem(`origin_tracking_email_${this.trackingId}`, email);
  }

  /**
   * Record a payment event with full tracking
   * @param {object} paymentData - Payment details
   * @param {string} email - User email for cross-device linking
   */
  recordPayment(paymentData, email) {
    const paymentTouchpoint = this.recordTouchpoint('payment', {
      ...paymentData,
      trackingId: this.trackingId,
      deviceFingerprint: this.deviceFingerprint
    }, email);

    // Add payment tracking ID to email linked data
    if (email && paymentData.trackingId) {
      const emailKey = `origin_email_tracking_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const existingData = JSON.parse(localStorage.getItem(emailKey) || '{}');
      const paymentIds = [...(existingData.paymentTrackingIds || [])];
      if (!paymentIds.includes(paymentData.trackingId)) {
        paymentIds.push(paymentData.trackingId);
      }
      existingData.paymentTrackingIds = paymentIds;
      localStorage.setItem(emailKey, JSON.stringify(existingData));
    }

    return paymentTouchpoint;
  }

  /**
   * Get current session data
   */
  getCurrentSession() {
    return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
  }

  /**
   * Get session history for this device
   */
  getSessionHistory() {
    return JSON.parse(localStorage.getItem(SESSION_HISTORY_KEY) || '[]');
  }

  /**
   * Get cross-device data linked to an email
   * @param {string} email - User email
   */
  getCrossDeviceData(email) {
    if (!email) return null;
    const emailKey = `origin_email_tracking_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    return JSON.parse(localStorage.getItem(emailKey) || 'null');
  }

  /**
   * Get all touchpoints across sessions for this device
   */
  getAllTouchpoints() {
    const history = this.getSessionHistory();
    let allTouchpoints = [];
    
    history.forEach(session => {
      const sessionData = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || '{}');
      if (sessionData.touchpoints) {
        allTouchpoints = [...allTouchpoints, ...sessionData.touchpoints];
      }
    });

    return allTouchpoints;
  }

  /**
   * Get tracking summary for support/dashboard
   */
  getTrackingSummary(email = null) {
    const currentSessionData = this.getCurrentSession();
    const history = this.getSessionHistory();
    const crossDevice = email ? this.getCrossDeviceData(email) : null;

    return {
      currentSession: currentSessionData || {
        sessionId: this.sessionId,
        trackingId: this.trackingId,
        deviceFingerprint: this.deviceFingerprint,
        startedAt: this.sessionStartTime
      },
      deviceHistory: {
        totalSessions: history.length,
        firstSession: history[0]?.sessionStart,
        lastSession: history[history.length - 1]?.sessionStart
      },
      crossDevice: crossDevice ? {
        email: crossDevice.email,
        linkedSessions: crossDevice.sessions?.length || 0,
        linkedDevices: crossDevice.devices?.length || 0,
        totalTouchpoints: crossDevice.touchpointCount || 0,
        paymentTrackingIds: crossDevice.paymentTrackingIds || [],
        firstSeen: crossDevice.firstSeen,
        lastSeen: crossDevice.lastSeen
      } : null,
      touchpointCount: this.touchpoints.length,
      userAgent: navigator.userAgent,
      platform: navigator.platform
    };
  }

  /**
   * Reconstruct user journey from all available data
   * This is the core "print tracking" feature - full visibility
   * @param {string} email - User email
   */
  reconstructUserJourney(email = null) {
    const sessions = this.getSessionHistory();
    const currentSession = this.getCurrentSession();
    const crossDevice = email ? this.getCrossDeviceData(email) : null;

    // Combine all touchpoints from all sources
    let allTouchpoints = [];

    // Add current session touchpoints
    if (currentSession?.touchpoints) {
      allTouchpoints = [...allTouchpoints, ...currentSession.touchpoints];
    }

    // Add cross-device touchpoints if email provided
    if (crossDevice) {
      // We have cross-device visibility
      allTouchpoints = allTouchpoints.map(tp => ({
        ...tp,
        crossDevice: crossDevice.devices.includes(tp.deviceFingerprint)
      }));
    }

    // Sort by timestamp
    allTouchpoints.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    return {
      userId: email || this.trackingId,
      totalSessions: sessions.length,
      uniqueDevices: [...new Set(sessions.map(s => s.deviceFingerprint))],
      touchpoints: allTouchpoints,
      journeyMap: this._createJourneyMap(allTouchpoints),
      attribution: this._calculateAttribution(allTouchpoints)
    };
  }

  /**
   * Create a visualizable journey map
   */
  _createJourneyMap(touchpoints) {
    const stages = {
      awareness: [],
      consideration: [],
      conversion: [],
      retention: []
    };

    touchpoints.forEach(tp => {
      switch (tp.type) {
        case 'page_view':
        case 'search':
          stages.awareness.push(tp);
          break;
        case 'view_record':
        case 'view_timeline':
          stages.consideration.push(tp);
          break;
        case 'payment':
        case 'registration':
          stages.conversion.push(tp);
          break;
        case 'return_visit':
        case 'support_interaction':
          stages.retention.push(tp);
          break;
        default:
          stages.awareness.push(tp);
      }
    });

    return stages;
  }

  /**
   * Calculate attribution data
   */
  _calculateAttribution(touchpoints) {
    const attribution = {
      firstTouch: touchpoints[0] || null,
      lastTouch: touchpoints[touchpoints.length - 1] || null,
      touchCountByType: {},
      totalTouchpoints: touchpoints.length,
      uniqueDevices: [...new Set(touchpoints.map(tp => tp.deviceFingerprint))].length,
      timeSpan: touchpoints.length > 1 
        ? new Date(touchpoints[touchpoints.length - 1].timestamp) - new Date(touchpoints[0].timestamp)
        : 0
    };

    touchpoints.forEach(tp => {
      attribution.touchCountByType[tp.type] = (attribution.touchCountByType[tp.type] || 0) + 1;
    });

    return attribution;
  }

  /**
   * Export all tracking data for backup
   * This enables data recovery across devices
   * @param {string} email - User email
   */
  exportTrackingData(email) {
    const data = {
      exportedAt: new Date().toISOString(),
      email,
      trackingId: this.trackingId,
      deviceFingerprint: this.deviceFingerprint,
      sessions: this.getSessionHistory(),
      currentSession: this.getCurrentSession(),
      crossDevice: this.getCrossDeviceData(email),
      userJourney: this.reconstructUserJourney(email)
    };

    return {
      data,
      json: JSON.stringify(data, null, 2),
      downloadUrl: this._createDownloadUrl(data)
    };
  }

  _createDownloadUrl(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    return URL.createObjectURL(blob);
  }

  /**
   * Import tracking data (for cross-device recovery)
   * @param {object} data - Tracking data to import
   */
  importTrackingData(data) {
    if (data.crossDevice) {
      const email = data.email;
      const emailKey = `origin_email_tracking_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      
      // Merge with existing data
      const existing = JSON.parse(localStorage.getItem(emailKey) || '{}');
      const merged = {
        ...existing,
        ...data.crossDevice,
        sessions: [...new Set([...(existing.sessions || []), ...(data.crossDevice.sessions || [])])],
        devices: [...new Set([...(existing.devices || []), ...(data.crossDevice.devices || [])])],
        paymentTrackingIds: [...new Set([...(existing.paymentTrackingIds || []), ...(data.crossDevice.paymentTrackingIds || [])])]
      };
      
      localStorage.setItem(emailKey, JSON.stringify(merged));
      return true;
    }
    return false;
  }

  /**
   * Clear all tracking data (for privacy/GDPR compliance)
   */
  clearAllTracking() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(TRACKING_KEY);
    localStorage.removeItem(DEVICE_FINGERPRINT_KEY);
    localStorage.removeItem(SESSION_HISTORY_KEY);
    
    // Clear email-linked data
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('origin_email_tracking_') || key.startsWith('origin_tracking_email_'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }
}

// Create singleton instance
const sessionTrackingService = new SessionTrackingService();

export default sessionTrackingService;
export { SessionTrackingService };
