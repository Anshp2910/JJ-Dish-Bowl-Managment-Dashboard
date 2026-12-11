// ===========================
// Order Bill — printable invoice preview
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
                <th className="text-center">Qty</th>
                <th className="text-right">Rent ₹/day</th>
                <th className="text-center">Days</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.inventoryId}>
                  <td><span className="inventory-item-code">{item.inventoryCode}</span></td>
                  <td>{item.inventoryName}</td>
                  <td className="text-center tabular-nums">{item.rentedQty}</td>
                  <td className="text-right tabular-nums">{formatCurrency(item.rentedPrice)}</td>
                  <td className="text-center tabular-nums">{order.durationDays}</td>
                  <td className="text-right tabular-nums">
                    {formatCurrency(item.rentedQty * item.rentedPrice * order.durationDays)}
                  </td>
                </tr>
              ))}
              {order.items.some((i) => i.missingQty > 0) && (
                <>
                  <tr>
                    <td colSpan={6} className="text-caption" style={{ background: 'var(--bg-subtle)' }}>
                      Missing / Damaged Charges
                    </td>
                  </tr>
                  {order.items
                    .filter((i) => i.missingQty > 0)
                    .map((item) => (
                      <tr key={`missing-${item.inventoryId}`}>
                        <td><span className="inventory-item-code">{item.inventoryCode}</span></td>
                        <td>{item.inventoryName} — missing</td>
                        <td className="text-center tabular-nums">{item.missingQty}</td>
                        <td className="text-right tabular-nums">{formatCurrency(item.missingChargeRate)}</td>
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
          replacement rate. Please settle the outstanding balance before your next booking.
        </p>
      </div>
    </Modal>
  );
}