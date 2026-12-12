// ===========================
// Analytics Integration (GA4 & Plausible)
// ===========================

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
    dataLayer: unknown[];
    plausible: (event: string, options?: { props?: Record<string, string | number | boolean> }) => void;
  }
}

// ===========================
// Google Analytics 4 (GA4)
// ===========================

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID || '';

// Initialize GA4
export function initGA() {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;

  // Add gtag script
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_path: window.location.pathname,
  });
}

// Track page view
export function trackPageView(url: string) {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_path: url,
  });
}

// Track custom events
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;
  window.gtag('event', eventName, params);
}

// ===========================
// Plausible Analytics
// ===========================

export const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || '';
export const PLAUSIBLE_API_HOST = process.env.NEXT_PUBLIC_PLAUSIBLE_API_HOST || 'https://plausible.io';

export function initPlausible() {
  if (typeof window === 'undefined' || !PLAUSIBLE_DOMAIN) return;

  const script = document.createElement('script');
  script.defer = true;
  script.dataset.domain = PLAUSIBLE_DOMAIN;
  script.src = `${PLAUSIBLE_API_HOST}/js/script.js`;
  document.head.appendChild(script);
}

export function trackPlausibleEvent(eventName: string, props?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined' || !window.plausible) return;
  window.plausible(eventName, { props });
}

// ===========================
// Unified Analytics Wrapper
// ===========================

export function initAnalytics() {
  if (typeof window === 'undefined') return;
  
  // Initialize both analytics providers
  if (GA_MEASUREMENT_ID) {
    initGA();
  }
  
  if (PLAUSIBLE_DOMAIN) {
    initPlausible();
  }
}

export function trackPageViewEvent(path: string) {
  trackPageView(path);
  trackPlausibleEvent('pageview', { path });
}

export function trackCustomEvent(eventName: string, params?: Record<string, string | number | boolean>) {
  trackEvent(eventName, params);
  trackPlausibleEvent(eventName, params);
}

// ===========================
// Business Event Helpers
// ===========================

export const AnalyticsEvents = {
  // Auth events
  SIGN_UP: 'sign_up',
  SIGN_IN: 'sign_in',
  SIGN_OUT: 'sign_out',
  PASSWORD_RESET_REQUESTED: 'password_reset_requested',
  PASSWORD_RESET_COMPLETED: 'password_reset_completed',
  
  // Order events
  ORDER_CREATED: 'order_created',
  ORDER_UPDATED: 'order_updated',
  ORDER_STATUS_CHANGED: 'order_status_changed',
  ORDER_SETTLED: 'order_settled',
  ORDER_CANCELLED: 'order_cancelled',
  
  // Customer events
  CUSTOMER_CREATED: 'customer_created',
  CUSTOMER_UPDATED: 'customer_updated',
  CUSTOMER_DELETED: 'customer_deleted',
  
  // Inventory events
  INVENTORY_ITEM_CREATED: 'inventory_item_created',
  INVENTORY_ITEM_UPDATED: 'inventory_item_updated',
  INVENTORY_ITEM_DELETED: 'inventory_item_deleted',
  LOW_STOCK_ALERT: 'low_stock_alert',
  
  // Payment events
  PAYMENT_INITIATED: 'payment_initiated',
  PAYMENT_COMPLETED: 'payment_completed',
  PAYMENT_FAILED: 'payment_failed',
  PAYMENT_REFUNDED: 'payment_refunded',
  
  // Navigation events
  PAGE_VIEW: 'page_view',
  NAVIGATION_CLICK: 'navigation_click',
  BUTTON_CLICK: 'button_click',
  
  // Error events
  ERROR_OCCURRED: 'error_occurred',
  API_ERROR: 'api_error',
};

export function trackBusinessEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  trackCustomEvent(eventName, params);
}

// ===========================
// React Hook for Analytics
// ===========================

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export function useAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname) {
      const url = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');
      trackPageViewEvent(url);
    }
  }, [pathname, searchParams]);

  return {
    trackEvent: trackCustomEvent,
    trackBusinessEvent,
    trackPageView: trackPageViewEvent,
    events: AnalyticsEvents,
  };
}