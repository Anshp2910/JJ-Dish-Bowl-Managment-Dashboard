// ===========================
// Order Tracking & Return Inspection
// ===========================

"use client";

import { useMemo, useState } from 'react';
import {
  X,
  CheckCircle2,
  Package,
  Truck,
  ClipboardCheck,
  Wallet,
  TriangleAlert,
  ArrowRight,
  FileText,
  Utensils,
} from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/utils';
import {
  useStoreData,
  getOrder,
  getLossLog,
  advanceOrderStatus,
  confirmReturn,
  settleOrder,
} from '../../store';
import { useToast } from '../../lib/useToast';
import Modal from '../ui/Modal';
import { getStatusLabel } from '../../lib/status';
import type { LossLogEntry, OrderItem, OrderStatus } from '../../types';

interface OrderTrackingModalProps {
  orderId: string;
  onClose: () => void;
  onViewBill: (orderId: string) => void;
}

const STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'BOOKED', label: 'Booked' },
  { status: 'OUT_FOR_DELIVERY', label: 'Dispatched / Out' },
  { status: 'RETURN_INSPECTION', label: 'Return Inspection' },
  { status: 'SETTLED', label: 'Settled' },
];

const STEP_ICONS = [Package, Truck, ClipboardCheck, CheckCircle2];

function stepIndexOf(status: OrderStatus): number {
  switch (status) {
    case 'BOOKED':
      return 0;
    case 'OUT_FOR_DELIVERY':
    case 'OVERDUE':
      return 1;
    case 'RETURN_INSPECTION':
    case 'RETURNED_UNPAID':
      return 2;
    case 'SETTLED':
      return 3;
    default:
      return 0;
  }
}

export default function OrderTrackingModal({ orderId, onClose, onViewBill }: OrderTrackingModalProps) {
  const order = useStoreData(() => getOrder(orderId));
  const lossEntries = useStoreData(() => getLossLog().filter((l) => l.orderId === orderId));
  const toast = useToast();
  const [edits, setEdits] = useState<Record<string, { dish: number; bowl: number }>>({});
  const [ackAction, setAckAction] = useState<'confirm' | 'settle' | null>(null);
  const [busy, setBusy] = useState(false);

  const currentStep = order ? stepIndexOf(order.status) : 0;
  const awaitingSettlement = order?.status === 'RETURNED_UNPAID';

  // Pre-confirmation the audit inputs are editable and default to the full
  // rented quantity; afterwards they reflect the inspected (persisted) counts.
  const isAuditable =
    order?.status === 'OUT_FOR_DELIVERY' ||
    order?.status === 'RETURN_INSPECTION' ||
    order?.status === 'OVERDUE';

  const rows = useMemo(() => {
    if (!order) return [];
    return order.items.map((item) => {
      // Pre-confirmation the audit input defaults to the full rented qty;
      // after confirmation it reflects the inspected (persisted) count.
      const defaultReturnedDish = isAuditable ? item.rentedDishQty : item.returnedGoodDishQty;
      const defaultReturnedBowl = isAuditable ? item.rentedBowlQty : item.returnedGoodBowlQty;
      const returnedGoodDish = edits[item.inventoryId]?.dish ?? defaultReturnedDish;
      const returnedGoodBowl = edits[item.inventoryId]?.bowl ?? defaultReturnedBowl;
      const missingDishQty = Math.max(0, item.rentedDishQty - returnedGoodDish);
      const missingBowlQty = Math.max(0, item.rentedBowlQty - returnedGoodBowl);
      return {
        item,
        returnedGoodDish,
        returnedGoodBowl,
        missingDishQty,
        missingBowlQty,
        addedCharge: missingDishQty * item.dishMissingRate + missingBowlQty * item.bowlMissingRate,
      };
    });
  }, [order, edits, isAuditable]);

  // Pre-confirm: totals are computed live from the return audit inputs.
  // Post-confirm: totals come from the persisted order.
  const missingTotal = isAuditable
    ? rows.reduce((sum, r) => sum + r.addedCharge, 0)
    : (order?.missingDamageTotal ?? 0);
  const missingDishPcs = isAuditable
    ? rows.reduce((sum, r) => sum + r.missingDishQty, 0)
    : (order?.items.reduce((sum, i) => sum + i.missingDishQty, 0) ?? 0);
  const missingBowlPcs = isAuditable
    ? rows.reduce((sum, r) => sum + r.missingBowlQty, 0)
    : (order?.items.reduce((sum, i) => sum + i.missingBowlQty, 0) ?? 0);
  const grandTotal = (order?.baseRentalTotal ?? 0) + missingTotal;
  const balanceDue = Math.max(0, grandTotal - (order?.advancePaid ?? 0));

  const handleReturnQtyChange = (item: OrderItem, field: 'dish' | 'bowl', value: number) => {
    const maxVal = field === 'dish' ? item.rentedDishQty : item.rentedBowlQty;
    const clamped = Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), maxVal);
    setEdits((prev) => ({ ...prev, [item.inventoryId]: { ...prev[item.inventoryId], [field]: clamped } }));
  };

  const runPrimaryAction = async () => {
    if (!order || busy) return;

    if (order.status === 'BOOKED' || order.status === 'OUT_FOR_DELIVERY' || order.status === 'OVERDUE') {
      setBusy(true);
      const result = await advanceOrderStatus(order.id);
      setBusy(false);
      if (result.ok) {
        toast.success(`Order ${order.orderNo} updated`, `Status moved to ${getStatusLabel(result.data.status)}.`);
      } else {
        const errorResult = result as { ok: false; error: string };
        toast.error('Cannot update order', errorResult.error);
      }
      return;
    }

    if (order.status === 'RETURN_INSPECTION') {
      if (ackAction !== 'confirm') {
        setAckAction('confirm');
        return;
      }
      setBusy(true);
      const result = await confirmReturn(
        order.id,
        rows.map((r) => ({
          inventoryId: r.item.inventoryId,
          returnedGoodDishQty: r.returnedGoodDish,
          returnedGoodBowlQty: r.returnedGoodBowl,
        })),
      );
      setBusy(false);
      setAckAction(null);
      if (result.ok) {
        setEdits({});
        const missing = result.data.missingDamageTotal;
        toast.success(
          `Return confirmed for ${order.orderNo}`,
          missing > 0
            ? `Good pieces restocked · ${formatCurrency(missing)} in missing/damage charges added.`
            : 'All pieces returned in good condition and restocked.',
        );
      } else {
        const errorResult = result as { ok: false; error: string };
        toast.error('Cannot confirm return', errorResult.error);
      }
      return;
    }

    if (awaitingSettlement) {
      if (ackAction !== 'settle') {
        setAckAction('settle');
        return;
      }
      setBusy(true);
      const result = await settleOrder(order.id);
      setBusy(false);
      setAckAction(null);
      if (result.ok) toast.success(`Order ${order.orderNo} settled`, 'Balance cleared. Items restocked.');
      else {
        const errorResult = result as { ok: false; error: string };
        toast.error('Cannot settle order', errorResult.error);
      }
    }
  };

  if (!order) {
    return (
      <Modal title="Order not found" onClose={onClose}>
        <div className="text-secondary">This order no longer exists.</div>
      </Modal>
    );
  }

  const primaryLabel =
    order.status === 'BOOKED'
      ? 'Mark Out for Delivery'
      : order.status === 'OUT_FOR_DELIVERY' || order.status === 'OVERDUE'
      ? 'Move to Return Inspection'
      : order.status === 'RETURN_INSPECTION'
      ? ackAction === 'confirm'
        ? 'Confirm — record charges'
        : 'Confirm Return'
      : awaitingSettlement
      ? ackAction === 'settle'
        ? 'Confirm — mark settled'
        : 'Record Payment & Settle'
      : 'Order closed';

  return (
    <Modal
      title={`Order #${order.orderNo}`}
      titleExtra={
        <div className="modal-title-meta">
          <span>{order.customerName}</span>
          <a href={`tel:${order.customerPhone}`} className="customer-phone-link">
            {order.customerPhone}
          </a>
        </div>
      }
      onClose={onClose}
      size="lg"
      footer={
        <>
          <div className="modal-footer-note">
            <span className="text-caption">Status: </span>
            <span className={`badge badge-${order.status === 'SETTLED' ? 'peacock' : 'gold'}`}>
              {getStatusLabel(order.status)}
            </span>
          </div>
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onViewBill(order.id)}>
              <FileText size={14} />
              View Bill
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              <X size={14} />
              Close
            </button>
            {order.status !== 'SETTLED' && (
              <button
                type="button"
                className={`btn ${awaitingSettlement ? 'btn-peacock' : 'btn-primary'}`}
                onClick={runPrimaryAction}
                disabled={busy}
              >
                {awaitingSettlement ? <Wallet size={14} /> : <ArrowRight size={14} />}
                {busy ? 'Working…' : primaryLabel}
              </button>
            )}
          </div>
        </>
      }
      belowFooter={
        ackAction ? (
          <div className="modal-ack-bar">
            <TriangleAlert size={14} style={{ color: 'var(--brand-primary)' }} />
            {ackAction === 'confirm'
              ? 'Confirming restocks good pieces, charges missing pieces at the item rate, and records them permanently in the loss log. Click the button again to proceed.'
              : 'Confirming records the remaining balance as collected and settles this order. Click the button again to proceed.'}
          </div>
        ) : null
      }
    >
      {/* Status timeline */}
      <div className="timeline">
        {STEPS.map((step, idx) => {
          const Icon = STEP_ICONS[idx];
          const isCompleted = idx < currentStep;
          const isActive = idx === currentStep && !awaitingSettlement;
          const isDue = awaitingSettlement && idx === 3;
          return (
            <div
              key={step.label}
              className={`timeline-step ${isActive ? 'active' : ''} ${isCompleted || isDue ? 'completed' : ''}`}
            >
              <div className="timeline-step-icon">
                <Icon size={14} />
              </div>
              <div className="timeline-step-label">{step.label}</div>
            </div>
          );
        })}
      </div>

      {/* Order info */}
      <div className="info-grid">
        <div className="info-cell">
          <div className="text-caption">Order Date</div>
          <div className="tabular-nums info-value">{formatDate(order.orderDate)}</div>
        </div>
        <div className="info-cell">
          <div className="text-caption">Return Date</div>
          <div className="tabular-nums info-value">{formatDate(order.returnDate)}</div>
        </div>
        <div className="info-cell">
          <div className="text-caption">Duration</div>
          <div className="tabular-nums info-value">{order.durationDays} days</div>
        </div>
        <div className="info-cell">
          <div className="text-caption">Advance Paid</div>
          <div className="tabular-nums info-value" style={{ color: 'var(--text-secondary)' }}>
            {formatCurrency(order.advancePaid)}
          </div>
        </div>
      </div>

      {/* Return quantity audit */}
      <div className="card mt-4">
        <div className="card-header">
          <h3 className="card-title">Return Quantity Audit</h3>
          <span className="text-caption" style={{ color: isAuditable ? 'var(--brand-primary)' : 'var(--text-secondary)' }}>
            {order.status === 'BOOKED'
              ? 'Locked until dispatch'
              : isAuditable
              ? 'Editable'
              : 'Confirmed — read only'}
          </span>
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Item Code & Name</th>
                <th className="text-center">Rented Dishes</th>
                <th className="text-center">Rented Bowls</th>
                <th className="text-center">Returned Good Dishes</th>
                <th className="text-center">Returned Good Bowls</th>
                <th className="text-center">Missing Dishes</th>
                <th className="text-center">Missing Bowls</th>
                <th className="text-right">Dish Miss Rate (₹/pc)</th>
                <th className="text-right">Bowl Miss Rate (₹/pc)</th>
                <th className="text-right">Added Missing Charge</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ item, returnedGoodDish, returnedGoodBowl, missingDishQty, missingBowlQty, addedCharge }) => (
                <tr key={item.inventoryId}>
                  <td>
                    <div className="audit-item-cell">
                      <span className="inventory-item-code">{item.inventoryCode}</span>
                      <span style={{ fontWeight: 500 }}>{item.inventoryName}</span>
                    </div>
                  </td>
                  <td className="text-center tabular-nums audit-readonly">{item.rentedDishQty}</td>
                  <td className="text-center tabular-nums audit-readonly">{item.rentedBowlQty}</td>
                  <td className="text-center">
                    {isAuditable ? (
                      <input
                        type="number"
                        className="form-input audit-qty-input"
                        value={returnedGoodDish}
                        min={0}
                        max={item.rentedDishQty}
                        onChange={(e) => handleReturnQtyChange(item, 'dish', parseInt(e.target.value, 10) || 0)}
                        aria-label={`Returned good dish quantity for ${item.inventoryName}`}
                      />
                    ) : (
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>{returnedGoodDish}</span>
                    )}
                  </td>
                  <td className="text-center">
                    {isAuditable ? (
                      <input
                        type="number"
                        className="form-input audit-qty-input"
                        value={returnedGoodBowl}
                        min={0}
                        max={item.rentedBowlQty}
                        onChange={(e) => handleReturnQtyChange(item, 'bowl', parseInt(e.target.value, 10) || 0)}
                        aria-label={`Returned good bowl quantity for ${item.inventoryName}`}
                      />
                    ) : (
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>{returnedGoodBowl}</span>
                    )}
                  </td>
                  <td className="text-center">
                    <span
                      className="tabular-nums"
                      style={{
                        fontWeight: 700,
                        color: missingDishQty > 0 ? 'var(--badge-kumkum)' : 'var(--text-secondary)',
                      }}
                    >
                      {missingDishQty}
                    </span>
                    {missingDishQty > 0 && (
                      <span className="badge badge-kumkum audit-missing-badge">Missing</span>
                    )}
                  </td>
                  <td className="text-center">
                    <span
                      className="tabular-nums"
                      style={{
                        fontWeight: 700,
                        color: missingBowlQty > 0 ? 'var(--badge-kumkum)' : 'var(--text-secondary)',
                      }}
                    >
                      {missingBowlQty}
                    </span>
                    {missingBowlQty > 0 && (
                      <span className="badge badge-kumkum audit-missing-badge">Missing</span>
                    )}
                  </td>
                  <td className="text-right tabular-nums">{formatCurrency(item.dishMissingRate)}</td>
                  <td className="text-right tabular-nums">{formatCurrency(item.bowlMissingRate)}</td>
                  <td className="text-right tabular-nums" style={{ fontWeight: 600 }}>
                    {addedCharge > 0 ? `+${formatCurrency(addedCharge)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment summary */}
      <div className="card mt-4">
        <div className="card-header">
          <h3 className="card-title">Payment Summary</h3>
          {(isAuditable || awaitingSettlement) && missingTotal > 0 && (
            <span className="badge badge-saffron">
              <TriangleAlert size={12} />
              Post-Return Charges
            </span>
          )}
        </div>
        <div className="payment-summary">
          <div className="payment-summary-row">
            <span className="payment-summary-label">Base Rental Total</span>
            <span className="payment-summary-value tabular-nums">{formatCurrency(order.baseRentalTotal)}</span>
          </div>
          <div className="payment-summary-row danger">
            <span className="payment-summary-label">
              Added Missing / Damage Charges
              {((isAuditable ? rows.reduce((sum, r) => sum + r.missingDishQty, 0) : (order?.items.reduce((sum, i) => sum + i.missingDishQty, 0) ?? 0)) + (isAuditable ? rows.reduce((sum, r) => sum + r.missingBowlQty, 0) : (order?.items.reduce((sum, i) => sum + i.missingBowlQty, 0) ?? 0))) > 0 && (
                <span className="payment-summary-badge">
                  {(isAuditable ? rows.reduce((sum, r) => sum + r.missingDishQty, 0) : (order?.items.reduce((sum, i) => sum + i.missingDishQty, 0) ?? 0)) + (isAuditable ? rows.reduce((sum, r) => sum + r.missingBowlQty, 0) : (order?.items.reduce((sum, i) => sum + i.missingBowlQty, 0) ?? 0))} missing pcs
                </span>
              )}
            </span>
            <span className="payment-summary-value tabular-nums">
              {missingTotal > 0 ? `+${formatCurrency(missingTotal)}` : '₹0'}
            </span>
          </div>
          <div className="payment-summary-row total">
            <span className="payment-summary-label" style={{ fontWeight: 600 }}>
              Updated Grand Total Payment
            </span>
            <span className="payment-summary-value tabular-nums">{formatCurrency(grandTotal)}</span>
          </div>
          <div className="payment-summary-row advance">
            <span className="payment-summary-label">Less: Advance Paid</span>
            <span className="payment-summary-value tabular-nums">-{formatCurrency(order.advancePaid)}</span>
          </div>
          <div className="payment-summary-row balance">
            <span className="payment-summary-label" style={{ fontWeight: 700, color: 'var(--brand-primary)' }}>
              Final Payable Balance
            </span>
            <span className="payment-summary-value tabular-nums" style={{ fontSize: 20 }}>
              {formatCurrency(balanceDue)}
            </span>
          </div>
        </div>
        {order.settledAt && (
          <div className="payment-settled-note">
            <CheckCircle2 size={14} />
            Settled on {formatDate(order.settledAt)} — full payment received.
          </div>
        )}
      </div>

      {/* Loss log */}
      {lossEntries.length > 0 && (
        <div className="card mt-4">
          <div className="card-header">
            <h3 className="card-title">Recorded Loss Log</h3>
            <span className="badge badge-kumkum">{lossEntries.length} entries</span>
          </div>
          <div style={{ padding: '8px 16px 16px' }}>
            {lossEntries.map((entry: LossLogEntry) => (
              <div key={entry.id} className="history-item">
                <div className="history-item-header">
                  <span className="history-item-order-no">{entry.itemCode}</span>
                  <span className="history-item-date">{formatDate(entry.recordedAt)}</span>
                </div>
                <div className="history-item-details">
                  <div className="history-item-row">
                    <strong>{entry.itemCode}</strong> — {entry.itemName}
                  </div>
                  <div className="history-item-row">
                    Missing Dishes: <strong>{entry.missingDishQty} pcs</strong> × {formatCurrency(entry.dishMissingRate)} ={' '}
                    <strong>{formatCurrency(entry.missingDishQty * entry.dishMissingRate)}</strong>
                  </div>
                  <div className="history-item-row">
                    Missing Bowls: <strong>{entry.missingBowlQty} pcs</strong> × {formatCurrency(entry.bowlMissingRate)} ={' '}
                    <strong>{formatCurrency(entry.missingBowlQty * entry.bowlMissingRate)}</strong>
                  </div>
                  <div className="history-item-row">
                    Total Loss: <strong>{formatCurrency(entry.totalLossAmount)}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}