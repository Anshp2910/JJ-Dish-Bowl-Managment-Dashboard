import { describe, it, expect } from 'vitest';
import {
  rupeesToPaise,
  paiseToRupees,
  formatPaise,
  parsePaise,
  addPaise,
  subtractPaise,
  multiplyPaise,
} from './currency';

describe('lib/currency', () => {
  describe('rupeesToPaise', () => {
    it('converts whole rupees to paise', () => {
      expect(rupeesToPaise(0)).toBe(0);
      expect(rupeesToPaise(1)).toBe(100);
      expect(rupeesToPaise(100)).toBe(10000);
    });

    it('converts decimal rupees to paise', () => {
      expect(rupeesToPaise(1.5)).toBe(150);
      expect(rupeesToPaise(1.25)).toBe(125);
      expect(rupeesToPaise(0.01)).toBe(1);
    });

    it('handles floating point edge cases', () => {
      expect(rupeesToPaise(0.1 + 0.2)).toBe(30); // 0.3 * 100 = 30
    });
  });

  describe('paiseToRupees', () => {
    it('converts paise back to rupees', () => {
      expect(paiseToRupees(0)).toBe(0);
      expect(paiseToRupees(100)).toBe(1);
      expect(paiseToRupees(150)).toBe(1.5);
      expect(paiseToRupees(125)).toBe(1.25);
    });
  });

  describe('formatPaise', () => {
    it('formats positive paise as Indian rupees', () => {
      expect(formatPaise(0)).toBe('₹0');
      expect(formatPaise(100)).toBe('₹1');
      expect(formatPaise(12345)).toBe('₹123.45');
      expect(formatPaise(100000)).toBe('₹1,000');
      expect(formatPaise(1234567)).toBe('₹12,345.67');
    });

    it('formats negative paise', () => {
      expect(formatPaise(-100)).toBe('-₹1');
      expect(formatPaise(-12345)).toBe('-₹123.45');
    });

    it('handles paise without decimal part', () => {
      expect(formatPaise(5000)).toBe('₹50');
      expect(formatPaise(100000)).toBe('₹1,000');
    });
  });

  describe('parsePaise', () => {
    it('parses formatted strings to paise', () => {
      expect(parsePaise('₹123.45')).toBe(12345);
      expect(parsePaise('1,000')).toBe(100000);
      expect(parsePaise('0')).toBe(0);
      expect(parsePaise('50')).toBe(5000);
    });

    it('parses negative values', () => {
      expect(parsePaise('-₹123.45')).toBe(-12345);
      expect(parsePaise('-100')).toBe(-10000);
    });

    it('handles edge cases', () => {
      expect(parsePaise('')).toBe(0);
      expect(parsePaise('abc')).toBe(0);
      expect(parsePaise('₹')).toBe(0);
    });
  });

  describe('addPaise', () => {
    it('adds paise correctly', () => {
      expect(addPaise(100, 200)).toBe(300);
      expect(addPaise(-100, 200)).toBe(100);
    });
  });

  describe('subtractPaise', () => {
    it('subtracts paise correctly', () => {
      expect(subtractPaise(300, 100)).toBe(200);
      expect(subtractPaise(100, 200)).toBe(-100);
    });
  });

  describe('multiplyPaise', () => {
    it('multiplies paise by factor', () => {
      expect(multiplyPaise(100, 3)).toBe(300);
      expect(multiplyPaise(150, 2)).toBe(300);
      expect(multiplyPaise(333, 3)).toBe(999); // 3.33 * 3 = 9.99
    });
  });

  describe('round-trip', () => {
    it('rupees -> paise -> rupees preserves value', () => {
      expect(paiseToRupees(rupeesToPaise(123.45))).toBe(123.45);
      expect(paiseToRupees(rupeesToPaise(0.01))).toBe(0.01);
      expect(paiseToRupees(rupeesToPaise(1000))).toBe(1000);
    });

    it('format -> parse preserves value', () => {
      const original = 1234567;
      const formatted = formatPaise(original);
      const parsed = parsePaise(formatted);
      expect(parsed).toBe(original);
    });
  });
});