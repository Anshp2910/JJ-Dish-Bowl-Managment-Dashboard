import { useState } from 'react';
import OrderTrackingModal from './orders/OrderTrackingModal';
import {
  getOrderListViewItems,
  getStatusBadgeVariant,
} from '../store';
import { formatCurrency, formatDate } from '../lib/utils';
import type { OrderListViewItem } from '../types';
import { Package } from 'lucide-react';

export default function OrdersPage() {
  const [trackingModalOrder, setTrackingModalOrder] = useState<OrderListViewItem | null>(null);

  const orderList = getOrderListViewItems();

  const handleTrackOrder = (order: OrderListViewItem) => {
    setTrackingModalOrder(order);
  };

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Tracking</h1>
          <p className="page-subtitle">
            Rental orders — track, inspect returns, and log loss/damage
          </p>
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">All Orders</h2>
          </div>
          <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
            {orderList.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Package size={48} />
                </div>
                <h3 className="empty-state-title">No orders yet</h3>
                <p className="empty-state-text">
                  Create your first rental order to see it here.
                </p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Order No</th>
                      <th>Customer</th>
                      <th>Period</th>
                      <th>Items Summary</th>
                      <th className="text-right">Base Total</th>
                      <th className="text-right">Missing/Damage</th>
                      <th className="text-right">Grand Total</th>
                      <th>Status</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderList.map((order) => {
                      const badgeVariant = getStatusBadgeVariant(order.status);
                      return (
                        <tr key={order.id}>
                          <td>
                            <span className="inventory-item-code">{order.orderNo}</span>
                          </td>
                          <td style={{ minWidth: 180 }}>
                            <div className="customer-name-cell">
                              <div className="customer-avatar">
                                {order.customerName.charAt(0)}
                              </div>
                              <div>
                                <div style={{ fontWeight: 500, fontSize: 13 }}>{order.customerName}</div>
                                <a
                                  href={`tel:${order.customerPhone}`}
                                  className="customer-phone-link"
                                  style={{ fontSize: 12 }}
                                >
                                  {order.customerPhone}
                                </a>
                              </div>
                            </div>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className="tabular-nums">{formatDate(order.orderDate)}</span>
                            <span style={{ color: 'var(--text-secondary)', margin: '0 4px' }}>→</span>
                            <span className="tabular-nums">{formatDate(order.returnDate)}</span>
                            <br />
                            <span className="text-caption" style={{ fontSize: 10 }}>{order.durationDays} days</span>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-secondary)' }} className="tabular-nums">
                            {order.itemsSummary}
                          </td>
                          <td className="text-right tabular-nums">
                            {formatCurrency(order.baseTotal)}
                          </td>
                          <td className="text-right tabular-nums">
                            {order.missingDamageExtra > 0 ? (
                              <span style={{ color: 'var(--badge-kumkum)', fontWeight: 600 }}>
                                +{formatCurrency(order.missingDamageExtra)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="text-right tabular-nums font-semibold">
                            {formatCurrency(order.grandTotal)}
                          </td>
                          <td>
                            <span className={`badge badge-${badgeVariant}`}>
                              <span className={`badge-dot ${order.status === 'OUT_FOR_DELIVERY' ? 'pulse' : ''}`} />
                              {order.statusLabel}
                            </span>
                          </td>
                          <td className="text-center">
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleTrackOrder(order)}
                              >
                                Track / Return
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleTrackOrder(order)}
                              >
                                View Bill
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {trackingModalOrder && (
        <OrderTrackingModal
          order={trackingModalOrder}
          onClose={() => setTrackingModalOrder(null)}
        />
      )}
    </div>
  );
}
