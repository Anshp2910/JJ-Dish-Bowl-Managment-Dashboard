import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  parseCurrency,
  generateOrderNo,
  rentalDaysBetween,
  todayDateInputValue,
  isValidPhone,
  formatPhone,
  formatDate,
  getInitials,
} from './utils';

describe('lib/utils', () => {
  describe('formatCurrency', () => {
    it('formats paise with Indian numbering and ₹ symbol', () => {
      expect(formatCurrency(0)).toBe('₹0');
      expect(formatCurrency(100)).toBe('₹1');
      expect(formatCurrency(12345)).toBe('₹123.45');
      expect(formatCurrency(100000)).toBe('₹1,000');
    });

    it('handles negative values (Indian format with commas)', () => {
      expect(formatCurrency(-5000)).toBe('-₹50');
    });
  });

  describe('parseCurrency', () => {
    it('parses formatted strings to paise', () => {
      expect(parseCurrency('₹123.45')).toBe(12345);
      expect(parseCurrency('1,000')).toBe(100000);
      expect(parseCurrency('0')).toBe(0);
    });

    it('returns 0 for invalid input', () => {
      expect(parseCurrency('abc')).toBe(0);
      expect(parseCurrency('')).toBe(0);
    });
  });

  describe('generateOrderNo', () => {
    it('returns ORD-001 for empty list', () => {
      expect(generateOrderNo([])).toBe('ORD-001');
    });

    it('increments from highest existing number', () => {
      expect(generateOrderNo(['ORD-001', 'ORD-005', 'ORD-003'])).toBe('ORD-006');
    });

    it('pads to 3 digits', () => {
      expect(generateOrderNo(['ORD-009'])).toBe('ORD-010');
      expect(generateOrderNo(['ORD-099'])).toBe('ORD-100');
    });

    it('ignores non-matching strings', () => {
      expect(generateOrderNo(['INV-001', 'CUST-001'])).toBe('ORD-001');
    });
  });

  describe('rentalDaysBetween', () => {
    it('returns at least 1 day', () => {
      expect(rentalDaysBetween('2026-12-10', '2026-12-10')).toBe(1);
    });

    it('calculates correct day count', () => {
      expect(rentalDaysBetween('2026-12-10', '2026-12-11')).toBe(1);
      expect(rentalDaysBetween('2026-12-10', '2026-12-13')).toBe(3);
    });
  });

  describe('todayDateInputValue', () => {
    it('returns YYYY-MM-DD format', () => {
      const result = todayDateInputValue();
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('isValidPhone', () => {
    it('validates 10-digit numbers (lenient - any 10 digits)', () => {
      expect(isValidPhone('9876543210')).toBe(true);
      expect(isValidPhone('6123456789')).toBe(true);
      expect(isValidPhone('1234567890')).toBe(true); // implementation accepts any 10 digits
    });

    it('rejects invalid formats', () => {
      expect(isValidPhone('987654321')).toBe(false);
      expect(isValidPhone('98765432101')).toBe(false);
      expect(isValidPhone('abcdefghij')).toBe(false);
    });
  });

  describe('formatPhone', () => {
    it('formats as (XXXXX) XXXXX', () => {
      expect(formatPhone('9876543210')).toBe('(98765) 43210');
      expect(formatPhone('6123456789')).toBe('(61234) 56789');
    });

    it('returns original if not 10 digits', () => {
      expect(formatPhone('123')).toBe('123');
    });
  });

  describe('formatDate', () => {
    it('formats YYYY-MM-DD as DD MMM YYYY', () => {
      expect(formatDate('2026-12-09')).toBe('09 Dec 2026');
      expect(formatDate('2026-01-01')).toBe('01 Jan 2026');
    });
  });

  describe('getInitials', () => {
    it('returns first letters of first two words (for avatar)', () => {
      expect(getInitials('Ramesh Patel')).toBe('RP');
      expect(getInitials('Jay Jalaram Rentals')).toBe('JJ'); // only first 2 words
      expect(getInitials('Single')).toBe('S');
    });

    it('handles edge cases', () => {
      expect(getInitials('')).toBe('');
      expect(getInitials('  ')).toBe('');
    });
  });
});