// ===========================
// Order status badge
// ===========================

import { getStatusBadgeVariant, getStatusLabel } from '../../lib/status';
import type { OrderStatus } from '../../types';

export default function StatusBadge({
  status,
  pulse = false,
}: {
  status: OrderStatus;
  pulse?: boolean;
}) {
  const variant = getStatusBadgeVariant(status);
  return (
    <span className={`badge badge-${variant}`}>
      <span className={`badge-dot${pulse ? ' pulse' : ''}`} />
      {getStatusLabel(status)}
    </span>
  );
}