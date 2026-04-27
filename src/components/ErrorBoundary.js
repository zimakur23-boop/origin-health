import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

/**
 * React Error Boundary Component
 * Catches JavaScript errors anywhere in the child component tree
 * Prevents entire app crash and shows user-friendly error UI
 * 
 * Production-ready with:
 * - Error logging (ready for Sentry integration)
 * - Recovery options (refresh, go home)
 * - Graceful degradation
 */

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log error details
    this.setState({
      error,
      errorInfo
    });

    // Log to console in development
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Send to error tracking service (Sentry, LogRocket, etc.)
    this.logError(error, errorInfo);
  }

  logError(error, errorInfo) {
    // Prepare error data
    const errorData = {
      error: error?.toString(),
      stack: error?.stack,
      componentStack: errorInfo?.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    // Log to localStorage for debugging (in production, send to Sentry)
    try {
      const errors = JSON.parse(localStorage.getItem('origin_errors') || '[]');
      errors.push(errorData);
      // Keep only last 10 errors
      if (errors.length > 10) errors.shift();
      localStorage.setItem('origin_errors', JSON.stringify(errors));
    } catch (e) {
      // Ignore localStorage errors
    }

    // Send to backend error tracking (if available)
    if (process.env.REACT_APP_API_URL) {
      fetch(`${process.env.REACT_APP_API_URL}/error-track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(errorData),
        // Silent - don't wait for response
        keepalive: true
      }).catch(() => {
        // Ignore network errors
      });
    }

    // Sentry integration (uncomment when Sentry is configured)
    /*
    if (window.Sentry) {
      window.Sentry.captureException(error, {
        extra: { componentStack: errorInfo?.componentStack }
      });
    }
    */
  }

  handleRefresh = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    if (this.props.onNavigate) {
      this.props.onNavigate('home');
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
            {/* Error Icon */}
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={40} className="text-red-600" />
            </div>

            {/* Error Title */}
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Something went wrong
            </h2>
            
            <p className="text-gray-600 mb-6">
              We apologize for the inconvenience. Our team has been notified of this error.
            </p>

            {/* Error Details (only in development) */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <div className="bg-gray-100 rounded-lg p-4 mb-6 text-left overflow-auto max-h-48">
                <p className="text-sm font-mono text-red-600 mb-2">
                  {this.state.error.toString()}
                </p>
                {this.state.errorInfo && (
                  <pre className="text-xs text-gray-600 overflow-x-auto">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </div>
            )}

            {/* Recovery Actions */}
            <div className="space-y-3">
              <button
                onClick={this.handleRefresh}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all"
              >
                <RefreshCw size={20} />
                Refresh Page
              </button>
              
              <button
                onClick={this.handleGoHome}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all"
              >
                <Home size={20} />
                Go to Home
              </button>
            </div>

            {/* Support Link */}
            <p className="mt-6 text-sm text-gray-500">
              Need help? Contact{' '}
              <a 
                href="mailto:support@origin.health" 
                className="text-blue-600 hover:underline"
              >
                support@origin.health
              </a>
            </p>

            {/* Error ID for support */}
            <p className="mt-4 text-xs text-gray-400">
              Error ID: {Math.random().toString(36).substring(2, 15).toUpperCase()}
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Smaller error boundary for specific sections
 * Shows inline error without breaking the entire page
 */
export class SectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Section error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
          <div className="flex items-center gap-2 text-red-700 mb-2">
            <AlertTriangle size={20} />
            <span className="font-medium">Failed to load this section</span>
          </div>
          <button
            onClick={this.handleRetry}
            className="text-sm text-red-600 hover:text-red-800 underline"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
