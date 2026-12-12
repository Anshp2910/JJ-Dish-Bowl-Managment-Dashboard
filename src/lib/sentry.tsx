// ===========================
// Sentry Error Tracking
// ===========================

import * as Sentry from '@sentry/nextjs';

export const SENTRY_DSN = process.env.SENTRY_DSN || '';
export const SENTRY_ENVIRONMENT = process.env.NODE_ENV || 'development';

// ===========================
// Initialize Sentry
// ===========================

export function initSentry() {
  if (!SENTRY_DSN) {
    console.log('Sentry DSN not configured, skipping initialization');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: SENTRY_ENVIRONMENT,
    
    // Performance monitoring
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    
    // Session replay
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    
    // Release tracking
    release: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
    
    // Filter out development errors
    ignoreErrors: [
      'Non-Error promise rejection captured',
      'Network request failed',
      'ResizeObserver loop limit exceeded',
    ],
    
    // Before send filter
    beforeSend(event, hint) {
      // Filter out development errors in production
      if (SENTRY_ENVIRONMENT === 'development') {
        return null;
      }
      
      // Filter out common non-actionable errors
      const error = hint.originalException;
      if (error instanceof Error) {
        // Ignore network errors
        if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
          return null;
        }
        // Ignore abort errors
        if (error.name === 'AbortError' || error.name === 'CancellationError') {
          return null;
        }
      }
      
      return event;
    },
    
    // Before send transaction
    beforeSendTransaction(transaction) {
      // Filter out health check transactions
      if (transaction.transaction?.includes('/api/health')) {
        return null;
      }
      return transaction;
    },
  });
}

// ===========================
// Error Capture Helpers
// ===========================

export function captureError(error: Error, context?: Record<string, unknown>) {
  if (!SENTRY_DSN) {
    console.error('Error (Sentry not configured):', error);
    return;
  }

  Sentry.captureException(error, {
    extra: context,
  });
}

export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info', context?: Record<string, unknown>) {
  if (!SENTRY_DSN) {
    console.log(`[${level}] ${message}`, context);
    return;
  }

  Sentry.captureMessage(message, {
    level,
    extra: context,
  });
}

// Capture API errors with context
export function captureApiError(
  error: Error,
  request: Request,
  context?: Record<string, unknown>
) {
  const url = new URL(request.url);
  
  Sentry.captureException(error, {
    tags: {
      method: request.method,
      url: url.pathname,
    },
    extra: {
      url: request.url,
      method: request.method,
      headers: Object.fromEntries(request.headers.entries()),
      ...context,
    },
  });
}

// Capture business logic errors
export function captureBusinessError(
  error: Error,
  operation: string,
  context?: Record<string, unknown>
) {
  Sentry.captureException(error, {
    tags: {
      operation,
    },
    extra: context,
  });
}

// Capture performance marks
export function startPerformanceMark(name: string) {
  if (typeof window !== 'undefined' && window.performance) {
    performance.mark(`${name}-start`);
  }
}

export function endPerformanceMark(name: string) {
  if (typeof window !== 'undefined' && window.performance) {
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
  }
}

// ===========================
// React Error Boundary with Sentry
// ===========================

import React from 'react';
import { ErrorBoundary } from '@sentry/nextjs';

interface SentryErrorBoundaryProps {
  children: React.ReactNode;
}

export function SentryErrorBoundary({ children }: SentryErrorBoundaryProps) {
  const fallback = React.useMemo(() => (
    <div style={{
      padding: '2rem',
      textAlign: 'center',
      minHeight: '50vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <h2 style={{ color: '#c2410c', marginBottom: '1rem' }}>Something went wrong</h2>
      <p style={{ color: '#57534E', marginBottom: '1.5rem' }}>
        We've been notified about this error. Please try refreshing the page.
      </p>
      <button
        onClick={() => window.location.reload()}
        style={{
          padding: '0.75rem 1.5rem',
          background: '#c2410c',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Refresh Page
      </button>
    </div>
  ), []);

  return (
    <ErrorBoundary
      fallback={fallback}
    >
      {children}
    </ErrorBoundary>
  );
}

// ===========================
// Sentry Performance Monitoring
// ===========================

export function startTransaction(name: string, op: string) {
  if (!SENTRY_DSN) return null;
  
  return Sentry.startSpan(
    {
      name,
      op,
    },
    () => {}
  );
}

export function addBreadcrumb(breadcrumb: Sentry.Breadcrumb) {
  if (!SENTRY_DSN) return;
  Sentry.addBreadcrumb(breadcrumb);
}

export function setUserContext(user: { id: string; email: string; name?: string } | null) {
  if (!SENTRY_DSN) return;
  
  if (user) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
      username: user.name,
    });
  } else {
    Sentry.setUser(null);
  }
}

export function setTag(key: string, value: string) {
  if (!SENTRY_DSN) return;
  Sentry.setTag(key, value);
}

export function setContext(name: string, context: Record<string, unknown>) {
  if (!SENTRY_DSN) return;
  Sentry.setContext(name, context);
}