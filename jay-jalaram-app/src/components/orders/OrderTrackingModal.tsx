import { useState, useEffect, useMemo } from 'react';
import { X, CheckCircle, Package, AlertTriangle, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/utils';
import {
  getOrder,
  confirmReturn,
  getLossLog,
} from '../../store';
import type {
  LossLogEntry,
  OrderListViewItem,
  OrderStatus,
  OrderItem,
} from '../../types';

interface OrderTrackingModalProps {
  order: OrderListViewItem;
  onClose: () => void;
}

const STATUS_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'BOOKED', label: 'Booked' },
  { status: 'DISPATCHED', label: 'Dispatched / Out' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { status: 'RETURN_INSPECTION', label: 'Return Inspection' },
  { status: 'RETURNED_UNPAID', label: 'Returned' },
  { status: 'SETTLED', label: 'Settled' },
];

function statusIndex(status: OrderStatus): number {
  return STATUS_STEPS.findIndex((s) => s.status === status);
}

export default function OrderTrackingModal({ order: orderView, onClose }: OrderTrackingModalProps) {
  const [localOrder, setLocalOrder] = useState<ReturnType<typeof getOrder>>(getOrder(orderView.id));
  const [returnDetails, setReturnDetails] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmReturnAck, setConfirmReturnAck] = useState(false);

  useEffect(() => {
    setLocalOrder(getOrder(orderView.id));
    const initial: Record<string, number> = {};
    if (localOrder) {
      for (const item of localOrder.items) {
        initial[item.inventoryId] = item.returnedGoodQty;
      }
    }
    setReturnDetails(initial);
  }, [orderView.id, localOrder?.id]);

  // Sync localOrder when parent order changes
  useEffect(() => {
    if (localOrder?.id !== orderView.id) {
      setLocalOrder(getOrder(orderView.id));
      const initial: Record<string, number> = {};
      if (localOrder) {
        for (const item of localOrder.items) {
          initial[item.inventoryId] = item.returnedGoodQty;
        }
      }
      setReturnDetails(initial);
    }
  }, [orderView, localOrder?.id]);

  const currentOrder = localOrder;

  const timelineStep = useMemo(() => {
    if (!currentOrder) return 0;
    return statusIndex(currentOrder.status);
  }, [currentOrder?.status]);

  const missingTotal = useMemo(() => {
    if (!currentOrder) return 0;
    return currentOrder.items.reduce((sum: number, item: OrderItem) => sum + item.addedMissingCharge, 0);
  }, [currentOrder?.items]);

  const grandTotal = useMemo(() => {
    if (!currentOrder) return 0;
    return currentOrder.baseRentalTotal + missingTotal;
  }, [currentOrder, missingTotal]);

  const balanceDue = useMemo(() => {
    if (!currentOrder) return 0;
    return Math.max(0, grandTotal - currentOrder.advancePaid);
  }, [grandTotal, currentOrder?.advancePaid]);

  const canEditReturn = useMemo(() => {
    if (!currentOrder) return false;
    return ['BOOKED', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION'].includes(currentOrder.status);
  }, [currentOrder?.status]);

  const handleReturnQtyChange = (inventoryId: string, qty: number) => {
    const order = currentOrder;
    if (!order) return;
    const item = order.items.find((i) => i.inventoryId === inventoryId);
    if (!item) return;
    const clamped = Math.max(0, Math.min(qty, item.rentedQty));
    setReturnDetails((prev) => ({ ...prev, [inventoryId]: clamped }));
  };

  const handleConfirmReturn = async () => {
    if (!currentOrder) return;
    if (!confirmReturnAck) {
      setConfirmReturnAck(true);
      return;
    }
    setIsSubmitting(true);
    const details = Object.entries(returnDetails).map(([inventoryId, returnedGoodQty]) => ({
      inventoryId,
      returnedGoodQty,
    }));
    const updated = confirmReturn(currentOrder.id, details);
    setLocalOrder(updated);
    setIsSubmitting(false);
    setConfirmReturnAck(false);
    window.location.reload();
  };

  

  if (!currentOrder) {
    return (
      <div className="modal-overlay">
        <div className="modal">
          <div className="modal-header">
            <h2 className="modal-title">Order # {orderView.orderNo}</h2>
            <button className="modal-close" onClick={onClose}><X size={18} /></button>
          </div>
          <div className="modal-body text-secondary">Order not found.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">
            Order #{currentOrder.orderNo}
            <span style={{ marginLeft: 12, fontWeight: 400, color: 'var(--text-secondary)', fontSize: 14, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {currentOrder.customerName}
            </span>
          </h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {/* Status Timeline */}
          <div className="card" style={{ marginBottom: '20px' }}>
            <div className="card-body" style={{ padding: '16px' }}>
              <div className="timeline">
                {STATUS_STEPS.map((step, idx) => {
                  const isActive = idx === timelineStep;
                  const isCompleted = idx < timelineStep;
                  return (
                    <div
                      key={step.status}
                      className={`timeline-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                    >
                      <div className="timeline-step-icon">
                        {isCompleted ? <CheckCircle size={14} /> : idx === 0 ? <Package size={14} /> : <ArrowRight size={14} />}
                      </div>
                      <div className="timeline-step-label">{step.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Order Info Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
            <div className="card">
              <div className="card-body" style={{ padding: '12px 16px' }}>
                <div className="text-caption">Order Date</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 4 }}>{formatDate(currentOrder.orderDate)}</div>
              </div>
            </div>
            <div className="card">
              <div className="card-body" style={{ padding: '12px 16px' }}>
                <div className="text-caption">Return Date</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 4 }}>{formatDate(currentOrder.returnDate)}</div>
              </div>
            </div>
            <div className="card">
              <div className="card-body" style={{ padding: '12px 16px' }}>
                <div className="text-caption">Duration</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 4 }}>{currentOrder.durationDays} days</div>
              </div>
            </div>
            <div className="card">
              <div className="card-body" style={{ padding: '12px 16px' }}>
                <div className="text-caption">Advance Paid</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 4, color: 'var(--text-secondary)' }}>
                  -{formatCurrency(currentOrder.advancePaid)}
                </div>
              </div>
            </div>
          </div>

          {/* Return Quantity Audit Table */}
          <div className="card" style={{ marginBottom: '20px' }}>
            <div className="card-header">
              <h3 className="card-title">Return Quantity Audit</h3>
              <span className="text-caption" style={{ color: canEditReturn ? 'var(--brand-primary)' : 'var(--text-secondary)' }}>
                {canEditReturn ? 'Editable' : 'Read-only'}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Item Code & Name</th>
                    <th className="text-center">Rented Qty</th>
                    <th className="text-center">Returned Good Qty</th>
                    <th className="text-center">Missing / Damaged Qty</th>
                    <th className="text-right">Missing Charge Rate (₹/pc)</th>
                    <th className="text-right">Added Missing Charge (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {currentOrder.items.map((item: OrderItem) => {
                    const returnQty = returnDetails[item.inventoryId] ?? item.returnedGoodQty;
                    const missingQty = Math.max(0, item.rentedQty - returnQty);
                    const addedCharge = missingQty * item.missingChargeRate;
                    return (
                      <tr key={item.inventoryId}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="inventory-item-code">{item.inventoryCode}</span>
                            <span style={{ fontWeight: 500 }}>{item.inventoryName}</span>
                          </div>
                        </td>
                        <td className="text-center tabular-nums" style={{ fontWeight: 600, background: 'var(--bg-subtle)' }}>
                          {item.rentedQty}
                        </td>
                        <td className="text-center">
                          {canEditReturn ? (
                            <input
                              type="number"
                              className="form-input"
                              value={returnQty}
                              onChange={(e) => handleReturnQtyChange(item.inventoryId, parseInt(e.target.value, 10) || 0)}
                              min={0}
                              max={item.rentedQty}
                              style={{ height: 36, textAlign: 'center', width: 90 }}
                            />
                          ) : (
                            <span className="tabular-nums" style={{ fontWeight: 600 }}>{returnQty}</span>
                          )}
                          <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                            (Default = Rented Qty)
                          </div>
                        </td>
                        <td className="text-center">
                          <span
                            className="tabular-nums"
                            style={{
                              fontWeight: 700,
                              color: missingQty > 0 ? 'var(--badge-kumkum)' : 'var(--text-secondary)',
                            }}
                          >
                            {missingQty}
                          </span>
                          {missingQty > 0 && (
                            <span className="badge badge-kumkum" style={{ marginLeft: 4, fontSize: 9, padding: '1px 5px' }}>
                              MISSING
                            </span>
                          )}
                        </td>
                        <td className="text-right tabular-nums">
                          ₹{item.missingChargeRate.toLocaleString('en-IN')}
                        </td>
                        <td className="text-right tabular-nums" style={{ fontWeight: 600 }}>
                          {addedCharge > 0 ? `+${formatCurrency(addedCharge)}` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Payment Summary</h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className="badge badge-saffron">
                  <AlertTriangle size={12} />
                  Post-Return Charges
                </span>
              </div>
            </div>
            <div className="payment-summary">
              <div className="payment-summary-row">
                <span className="payment-summary-label">Base Rental Total</span>
                <span className="payment-summary-value tabular-nums">{formatCurrency(currentOrder.baseRentalTotal)}</span>
              </div>

              <div className="payment-summary-row danger">
                <span className="payment-summary-label">
                  Added Missing / Damage Charges
                  {missingTotal > 0 && (
                    <span className="payment-summary-badge">
                      {(() => { const filtered = currentOrder.items.filter((i: OrderItem) => i.addedMissingCharge > 0); return filtered.reduce((s: number, i: OrderItem) => s + i.missingQty, 0); })()} missing pcs
                    </span>
                  )}
                </span>
                <span className="payment-summary-value tabular-nums">
                  {missingTotal > 0 ? `+${formatCurrency(missingTotal)}` : '₹0'}
                </span>
              </div>

              <div className="payment-summary-row total">
                <span className="payment-summary-label" style={{ fontWeight: 600 }}>Updated Grand Total Payment</span>
                <span className="payment-summary-value tabular-nums">{formatCurrency(grandTotal)}</span>
              </div>

              <div className="payment-summary-row advance">
                <span className="payment-summary-label">Less: Advance Paid</span>
                <span className="payment-summary-value tabular-nums">-{formatCurrency(currentOrder.advancePaid)}</span>
              </div>

              <div className="payment-summary-row balance">
                <span className="payment-summary-label" style={{ fontWeight: 700, color: 'var(--brand-primary)' }}>
                  Final Payable Balance
                </span>
                <span className="payment-summary-value tabular-nums" style={{ fontFamily: "'Fraunces', serif", fontSize: 20 }}>
                  {formatCurrency(balanceDue)}
                </span>
              </div>
            </div>
          </div>

          {/* Change log — missing items */}
          {(() => { const log = getLossLog().filter((l: LossLogEntry) => l.orderNo === currentOrder.orderNo).sort((a: LossLogEntry, b: LossLogEntry) => b.recordedAt.localeCompare(a.recordedAt)); return log.length > 0 ? ( <div className="card" style={{ marginTop: '20px' }}> <div className="card-header"> <h3 className="card-title">Recorded Loss Log</h3> <span className="badge badge-kumkum">{log.length} entries</span> </div> <div style={{ padding: '0 16px' }}> {log.map((entry: LossLogEntry) => ( <div key={entry.id} className="history-item" style={{ marginBottom: '8px' }}> <div className="history-item-header"> <span className="history-item-order-no">{entry.orderNo}</span> <span className="history-item-date">{formatDate(entry.recordedAt)}</span> </div> <div className="history-item-details"> <div className="history-item-row"> <strong>{entry.itemCode}</strong> — {entry.itemName} </div> <div className="history-item-row"> Missing: <strong>{entry.missingQty} pcs</strong> × ₹{entry.missingChargeRate} = <strong>{formatCurrency(entry.totalLossAmount)}</strong> </div> </div> </div> ))} </div> </div> ) : null; })()}
        </div>

        <div
          className="modal-footer"
          style={{ padding: '16px 24px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div>
            <span className="text-caption">Status: </span>
            <span className={`badge badge-${canEditReturn ? 'gold' : 'peacock'}`}>{STATUS_STEPS.find((s) => s.status === currentOrder.status)?.label || currentOrder.status}</span>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={onClose}>
              <X size={14} />
              Close
            </button>
            {canEditReturn && (
              <button
                className="btn btn-primary"
                onClick={handleConfirmReturn}
                disabled={isSubmitting}
              >
                <CheckCircle size={14} />
                {isSubmitting ? 'Processing...' : confirmReturnAck ? 'Confirm Return' : 'Confirm Return'}
              </button>
            )}
          </div>
        </div>

        {confirmReturnAck && (
          <div
            className="modal-footer"
            style={{ background: 'var(--bg-subtle)', padding: '12px 24px', borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--text-secondary)', textAlign: 'center' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <AlertTriangle size={14} style={{ color: 'var(--brand-primary)' }} />
              <span>
                Confirming will add returned quantities back to stock and record missing items permanently.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
