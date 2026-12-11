import { describe, it, expect } from 'vitest';
import { getStatusLabel, getStatusBadgeVariant } from './status';

describe('lib/status', () => {
  describe('getStatusLabel', () => {
    it('returns correct labels for all statuses', () => {
      expect(getStatusLabel('BOOKED')).toBe('Booked');
      expect(getStatusLabel('OUT_FOR_DELIVERY')).toBe('Out for Delivery');
      expect(getStatusLabel('RETURN_INSPECTION')).toBe('Return Inspection');
      expect(getStatusLabel('RETURNED_UNPAID')).toBe('Returned (Unpaid)');
      expect(getStatusLabel('SETTLED')).toBe('Settled');
      expect(getStatusLabel('OVERDUE')).toBe('Overdue');
    });
  });

  describe('getStatusBadgeVariant', () => {
    it('returns correct badge variants', () => {
      expect(getStatusBadgeVariant('BOOKED')).toBe('gold');
      expect(getStatusBadgeVariant('OUT_FOR_DELIVERY')).toBe('terracotta');
      expect(getStatusBadgeVariant('RETURN_INSPECTION')).toBe('saffron');
      expect(getStatusBadgeVariant('RETURNED_UNPAID')).toBe('kumkum');
      expect(getStatusBadgeVariant('SETTLED')).toBe('peacock');
      expect(getStatusBadgeVariant('OVERDUE')).toBe('kumkum');
    });
  });
});