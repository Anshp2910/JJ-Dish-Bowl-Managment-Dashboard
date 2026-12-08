// ===========================
// Canonical order status labels & badge variants.
// Kept in its own module so UI copy stays consistent everywhere.
// ===========================

import type { OrderStatus } from '../types';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  BOOKED: 'Booked',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  RETURN_INSPECTION: 'Return Inspection',
  RETURNED_UNPAID: 'Returned (Unpaid)',
  SETTLED: 'Settled',
  OVERDUE: 'Overdue',
};

export const STATUS_BADGE_VARIANTS: Record<
  OrderStatus,
  'terracotta' | 'peacock' | 'gold' | 'kumkum' | 'saffron' | 'outline'
> = {
  BOOKED: 'gold',
  OUT_FOR_DELIVERY: 'terracotta',
  RETURN_INSPECTION: 'saffron',
  RETURNED_UNPAID: 'kumkum',
  SETTLED: 'peacock',
  OVERDUE: 'kumkum',
};

export function getStatusLabel(status: OrderStatus): string {
  return STATUS_LABELS[status];
}

export function getStatusBadgeVariant(
  status: OrderStatus,
): 'terracotta' | 'peacock' | 'gold' | 'kumkum' | 'saffron' | 'outline' {
  return STATUS_BADGE_VARIANTS[status];
}