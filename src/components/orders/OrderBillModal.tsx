// ===========================
// Order Bill — printable invoice preview (Dish & Bowl)
// ===========================

"use client";

import { Printer, FileText } from 'lucide-react';
import { useStoreData, getOrder } from '../../store';
import { printInvoice } from '../../lib/invoice';
import { formatCurrency, formatDate } from '../../lib/utils';
import { useToast } from '../../lib/useToast';
import Modal from '../ui/Modal';

interface OrderBillModalProps {
  orderId: string;
  onClose: () => void;
}

export default function OrderBillModal({ orderId, onClose }: OrderBillModalProps) {
  const order = useStoreData(() => getOrder(orderId));
  const toast = useToast();

  if (!order) {
    return (
      <Modal title="Bill" onClose={onClose}>
        <div className="text-secondary">This order no longer exists.</div>
      </Modal>
    );
  }

  return (
    <Modal
      title={`Bill — ${order.orderNo}`}
      titleExtra={
        <div className="modal-title-meta">
          <span>{order.customerName}</span>
          <span>{formatDate(order.orderDate)}</span>
        </div>
      }
      onClose={onClose}
      size="lg"
      footer={
        <>
          <div className="modal-footer-note">
            Balance due: <strong className="tabular-nums">{formatCurrency(order.balanceDue)}</strong>
          </div>
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const opened = printInvoice(order);
                if (!opened) {
                  toast.error('Pop-up blocked', 'Allow pop-ups for this site to print the bill.');
                }
              }}
            >
              <Printer size={14} />
              Print Bill
            </button>
          </div>
        </>
      }
    >
      <div className="bill-preview">
        <div className="bill-preview-head">
          <FileText size={18} />
          <div>
            <div className="bill-preview-title">Jay Jalaram Rentals</div>
            <div className="bill-preview-sub">
              {order.orderNo} · {order.durationDays}-day rental · {order.items.length} item types
            </div>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Item</th>
                <th className="text-center">Dish Qty</th>
                <th className="text-center">Bowl Qty</th>
                <th className="text-right">Rate ₹/pc/day</th>
                <th className="text-center">Days</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => {
                // Rental charged on dish quantity only. Bowls are issued at ₹0 rental.
                const amount = item.rentedDishQty * item.combinedRatePerPc * order.durationDays;
                return (
                  <tr key={item.inventoryId}>
                    <td><span className="inventory-item-code">{item.inventoryCode}</span></td>
                    <td>{item.inventoryName}</td>
                    <td className="text-center tabular-nums">{item.rentedDishQty}</td>
                    <td className="text-center tabular-nums">{item.rentedBowlQty}</td>
                    <td className="text-right tabular-nums">{formatCurrency(item.combinedRatePerPc)}</td>
                    <td className="text-center tabular-nums">{order.durationDays}</td>
                    <td className="text-right tabular-nums">{formatCurrency(amount)}</td>
                  </tr>
                );
              })}
              {order.items.some((i) => i.missingDishQty > 0 || i.missingBowlQty > 0) && (
                <>
                  <tr>
                    <td colSpan={7} className="text-caption" style={{ background: 'var(--bg-subtle)' }}>
                      Missing / Damaged Charges
                    </td>
                  </tr>
                  {order.items
                    .filter((i) => i.missingDishQty > 0 || i.missingBowlQty > 0)
                    .map((item) => (
                      <tr key={`missing-${item.inventoryId}`}>
                        <td><span className="inventory-item-code">{item.inventoryCode}</span></td>
                        <td>{item.inventoryName} — missing</td>
                        <td className="text-center tabular-nums" style={{ color: 'var(--badge-kumkum)' }}>{item.missingDishQty}</td>
                        <td className="text-center tabular-nums" style={{ color: 'var(--badge-kumkum)' }}>{item.missingBowlQty}</td>
                        <td className="text-right tabular-nums">{formatCurrency(item.dishMissingRate)} / {formatCurrency(item.bowlMissingRate)}</td>
                        <td className="text-center tabular-nums">—</td>
                        <td className="text-right tabular-nums" style={{ color: 'var(--badge-kumkum)', fontWeight: 600 }}>
                          +{formatCurrency(item.addedMissingCharge)}
                        </td>
                      </tr>
                    ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="bill-totals">
          <div className="bill-totals-row">
            <span>Base Rental Total</span>
            <span className="tabular-nums">{formatCurrency(order.baseRentalTotal)}</span>
          </div>
          <div className="bill-totals-row">
            <span>Added Missing / Damage Charges</span>
            <span className="tabular-nums">+{formatCurrency(order.missingDamageTotal)}</span>
          </div>
          <div className="bill-totals-row grand">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatCurrency(order.grandTotal)}</span>
          </div>
          <div className="bill-totals-row">
            <span>Less: Advance Paid</span>
            <span className="tabular-nums">-{formatCurrency(order.advancePaid)}</span>
          </div>
          <div className="bill-totals-row due">
            <span>Balance Due</span>
            <span className="tabular-nums">{formatCurrency(order.balanceDue)}</span>
          </div>
        </div>

        <p className="bill-terms">
          Rentals are charged per piece per day. Missing or damaged pieces are charged at the per-piece
          replacement rate (separate rates for dishes and bowls). Please settle the outstanding balance before your next booking.
        </p>
      </div>
    </Modal>
  );
}
