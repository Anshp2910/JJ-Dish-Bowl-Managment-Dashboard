// ===========================
// Auth Utilities
// ===========================

import { randomBytes } from 'crypto';

/**
 * Generate a secure random token for password reset, email verification, etc.
 */
export function generateResetToken(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Generate a secure random token for API keys, etc.
 */
export function generateApiToken(): string {
  return `jjr_${randomBytes(24).toString('base64url')}`;
}

/**
 * Hash a password using bcrypt
 */
import bcrypt from 'bcryptjs';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

/**
 * Verify a password against a bcrypt hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a secure order number
 */
export function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${timestamp}-${random}`;
}

/**
 * Generate a customer ID
 */
export function generateCustomerId(): string {
  return `cust-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Generate an inventory ID
 */
export function generateInventoryId(): string {
  return `inv-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Generate an order ID
 */
export function generateOrderId(): string {
  return `ord-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Generate an inventory item ID
 */
export function generateInventoryItemId(): string {
  return `inv-item-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Generate a loss log ID
 */
export function generateLossLogId(): string {
  return `loss-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Sanitize string for safe use in HTML/URLs
 */
export function sanitizeString(str: string): string {
  return str
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
}

/**
 * Validate Indian phone number
 */
export function validateIndianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(cleaned);
}

/**
 * Format phone number for display
 */
export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

/**
 * Calculate rental days between two dates
 */
export function calculateRentalDays(startDate: Date | string, endDate: Date | string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Format currency in Indian Rupees
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Calculate order totals
 */
export function calculateOrderTotals(
  items: Array<{ qty: number; price: number }>,
  days: number,
  advanceRatio: number = 0
): { baseTotal: number; grandTotal: number; advance: number; balance: number } {
  const baseTotal = items.reduce((sum, item) => sum + item.qty * item.price * days, 0);
  const advance = Math.round(baseTotal * advanceRatio);
  const balance = Math.max(0, baseTotal - advance);
  
  return {
    baseTotal,
    grandTotal: baseTotal,
    advance,
    balance,
  };
}

/**
 * Calculate missing/damage charges
 */
export function calculateMissingCharges(
  items: Array<{ missingQty: number; chargeRate: number }>
): number {
  return items.reduce((sum, item) => sum + item.missingQty * item.chargeRate, 0);
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Format number with Indian number system (lakhs, crores)
 */
export function formatIndianNumber(num: number): string {
  if (num >= 10000000) {
    return (num / 10000000).toFixed(2) + ' Cr';
  }
  if (num >= 100000) {
    return (num / 100000).toFixed(2) + ' L';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(2) + ' K';
  }
  return num.toString();
}

/**
 * Sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries) {
        const delay = baseDelay * Math.pow(2, i) + Math.random() * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    throw lastError!;
  }
}