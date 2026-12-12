// ===========================
// Customers — directory, add/edit modal, history drawer
// ===========================

"use client";

import { useMemo, useState } from 'react';
import {
  Plus,
  Phone,
  MapPin,
  Eye,
  Trash2,
  Pencil,
  X,
  Users,
  Search,
} from 'lucide-react';
import { formatCurrency, formatDate, formatPhone, getInitials, isValidPhone } from '../lib/utils';
import { getStatusLabel, getStatusBadgeVariant } from '../lib/status';
import {
  useStoreData,
  getCustomerSummaries,
  getCustomer,
  getCustomerOrders,
  getLossLog,
  addCustomer,
  updateCustomer,
  deleteCustomer,
} from '../store';
import { useToast } from '../lib/useToast';
import Modal from './ui/Modal';
import ConfirmDialog from './ui/ConfirmDialog';
import type { Customer, CustomerSummary, RentalOrder, LossLogEntry } from '../types';

export default function CustomersPage() {
  const summaries = useStoreData(getCustomerSummaries);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Customer | 'new' | null>(null);
  const [drawerCustomerId, setDrawerCustomerId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerSummary | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return summaries;
    const q = search.trim().toLowerCase();
    return summaries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.address.toLowerCase().includes(q),
    );
  }, [summaries, search]);

  const drawerSummary = drawerCustomerId
    ? summaries.find((c) => c.id === drawerCustomerId) ?? null
    : null;

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">
            {summaries.length} registered customers · {summaries.filter((c) => c.totalOrders > 0).length} with orders
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={14} />
          Add Customer
        </button>
      </div>

      <div className="search-bar mb-4">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search by name, phone, or address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search customers"
        />
      </div>

      <div className="table-container">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Users size={48} /></div>
            <h3 className="empty-state-title">No customers found</h3>
            <p className="empty-state-text">
              {search ? 'Try a different search term.' : 'Add your first customer to get started.'}
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 48 }}><span className="sr-only">Avatar</span></th>
                  <th>Customer Name</th>
                  <th>Mobile Number</th>
                  <th>Address</th>
                  <th>Total Orders</th>
                  <th className="text-right">Total Business Value</th>
                  <th className="text-right">Pending Dues</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    className="clickable-row"
                    onClick={() => setDrawerCustomerId(customer.id)}
                  >
                    <td>
                      <div className="customer-avatar" aria-hidden="true">
                        {getInitials(customer.name)}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500 }}>{customer.name}</span>
                    </td>
                    <td>
                      <a
                        href={`tel:${customer.phone}`}
                        className="customer-phone-link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {formatPhone(customer.phone)}
                      </a>
                    </td>
                    <td style={{ maxWidth: 240 }}>
                      <span className="truncate" title={customer.address} style={{ maxWidth: 240 }}>
                        {customer.address}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-outline" style={{ fontWeight: 600 }}>
                        {customer.totalOrders}
                      </span>
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600 }}>{formatCurrency(customer.totalBusinessValue)}</span>
                    </td>
                    <td className="text-right tabular-nums">
                      {customer.pendingDues > 0 ? (
                        <span style={{ color: 'var(--badge-kumkum)', fontWeight: 600 }}>
                          {formatCurrency(customer.pendingDues)}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--badge-peacock)', fontWeight: 500 }}>Settled</span>
                      )}
                    </td>
                    <td className="text-center">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDrawerCustomerId(customer.id);
                          }}
                          title="View history"
                          aria-label={`View history for ${customer.name}`}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            const found = getCustomer(customer.id);
                            if (found) setEditing(found);
                          }}
                          title="Edit"
                          aria-label={`Edit ${customer.name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(customer);
                          }}
                          title="Delete"
                          aria-label={`Delete ${customer.name}`}
                          style={{ color: 'var(--badge-kumkum)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <CustomerModal
          customer={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}

      {drawerSummary && (
        <CustomerDrawer
          summary={drawerSummary}
          onClose={() => setDrawerCustomerId(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.name}?`}
          confirmLabel="Delete customer"
          message={
            deleteTarget.totalOrders > 0
              ? `This customer has ${deleteTarget.totalOrders} order(s) in history. Customers with unsettled orders cannot be deleted.`
              : 'This customer will be permanently removed from the directory.'
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const target = deleteTarget;
            setDeleteTarget(null);
            const result = await deleteCustomer(target.id);
            if (result.ok) {
              toast.success('Customer deleted', `${target.name} was removed.`);
            } else {
              const errorResult = result as { ok: false; error: string };
              toast.error('Cannot delete customer', errorResult.error);
            }
          }}
        />
      )}
    </div>
  );
}

// ===========================
// Add / Edit customer modal
// ===========================

function CustomerModal({
  customer,
  onClose,
}: {
  customer?: Customer;
  onClose: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Customer name is required';
    if (!isValidPhone(phone)) next.phone = 'Enter a valid 10-digit Indian mobile number';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    const result = customer
      ? await updateCustomer(customer.id, { name, phone, address })
      : await addCustomer({ name, phone, address });
    setSaving(false);

    if (result.ok) {
      toast.success(
        customer ? `${result.data.name} updated` : `${result.data.name} added to directory`,
      );
      onClose();
    } else {
      const errorResult = result as { ok: false; error: string };
      setErrors({ form: errorResult.error });
    }
  };

  return (
    <Modal
      title={customer ? 'Edit Customer' : 'Add Customer'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : customer ? 'Save Changes' : 'Add Customer'}
          </button>
        </>
      }
    >
      <div className="form-group mb-3">
        <label className="form-label" htmlFor="cName">Customer Name *</label>
        <input
          id="cName"
          type="text"
          className={`form-input ${errors.name ? 'error' : ''}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
        />
        {errors.name && <span className="form-error">{errors.name}</span>}
      </div>

      <div className="form-group mb-3">
        <label className="form-label" htmlFor="cPhone">Mobile Number *</label>
        <input
          id="cPhone"
          type="tel"
          className={`form-input ${errors.phone ? 'error' : ''}`}
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
          placeholder="10-digit mobile number"
          maxLength={10}
          inputMode="numeric"
        />
        {errors.phone && <span className="form-error">{errors.phone}</span>}
        <span className="form-hint">10-digit Indian mobile number</span>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="cAddress">Default Address</label>
        <textarea
          id="cAddress"
          className="form-textarea"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Default delivery address"
          rows={3}
        />
      </div>

      {errors.form && (
        <div className="form-error mt-2" role="alert">
          {errors.form}
        </div>
      )}
    </Modal>
  );
}

// ===========================
// Customer history drawer
// ===========================

function CustomerDrawer({
  summary,
  onClose,
}: {
  summary: CustomerSummary;
  onClose: () => void;
}) {
  const orders = useStoreData(() => getCustomerOrders(summary.id));
  const lossLog = useStoreData(() =>
    getLossLog().filter((l: LossLogEntry) => l.customerId === summary.id),
  );

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div
        className="drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${summary.name} history`}
      >
        <div className="drawer-header">
          <h2 className="drawer-title">{summary.name}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-meta">
          <div className="drawer-meta-row">
            <a href={`tel:${summary.phone}`} className="customer-phone-link" style={{ fontSize: 14, fontWeight: 600 }}>
              <Phone size={14} />
              {formatPhone(summary.phone)}
            </a>
          </div>
          <div className="drawer-meta-row">
            <MapPin size={14} />
            <span>{summary.address || 'No address on file'}</span>
          </div>
          <div className="drawer-meta-stats">
            <span>Orders: <strong>{summary.totalOrders}</strong></span>
            <span>Business: <strong className="tabular-nums">{formatCurrency(summary.totalBusinessValue)}</strong></span>
            {summary.pendingDues > 0 && (
              <span style={{ color: 'var(--badge-kumkum)' }}>
                Pending: <strong className="tabular-nums">{formatCurrency(summary.pendingDues)}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="drawer-body">
          <div className="text-caption" style={{ marginBottom: '12px' }}>Rental Order History</div>
          {orders.length === 0 ? (
            <div className="text-secondary" style={{ textAlign: 'center', padding: '24px 0' }}>
              No rental orders for this customer.
            </div>
          ) : (
            <div className="history-list">
              {orders.map((order: RentalOrder) => (
                <div key={order.id} className="history-item">
                  <div className="history-item-header">
                    <span className="history-item-order-no">{order.orderNo}</span>
                    <span className="history-item-date">
                      {formatDate(order.orderDate)} → {formatDate(order.returnDate)}
                    </span>
                  </div>
                  <div className="history-item-details">
                    <div className="history-item-row">
                      <strong>{order.durationDays}</strong> day order · {order.items.length} item types
                    </div>
                    {order.items.slice(0, 3).map((item) => (
                      <div key={item.inventoryId} className="history-item-row">
                        {item.inventoryCode}: {item.rentedDishQty} dishes, {item.rentedBowlQty} bowls
                        {(item.missingDishQty > 0 || item.missingBowlQty > 0) && (
                          <span className="badge badge-kumkum" style={{ marginLeft: 4, fontSize: 9, padding: '1px 4px' }}>
                            {item.missingDishQty}D, {item.missingBowlQty}B missing
                          </span>
                        )}
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <div className="history-item-row">+{order.items.length - 3} more items</div>
                    )}
                  </div>
                  <div className="history-item-total">
                    <span className="history-item-total-label">Grand Total</span>
                    <span className="history-item-total-value tabular-nums">
                      {formatCurrency(order.grandTotal)}
                    </span>
                  </div>
                  <div className="history-item-footer">
                    <span className={`badge badge-${getStatusBadgeVariant(order.status)}`}>
                      {getStatusLabel(order.status)}
                    </span>
                    {order.balanceDue > 0 ? (
                      <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--badge-kumkum)' }}>
                        Balance due {formatCurrency(order.balanceDue)}
                      </span>
                    ) : (
                      <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--badge-peacock)' }}>
                        Fully settled
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '24px' }}>
            <div className="text-caption" style={{ marginBottom: '12px' }}>Missing / Damaged Item History</div>
            {lossLog.length === 0 ? (
              <div className="text-secondary" style={{ textAlign: 'center', padding: '16px 0' }}>
                No missing items recorded.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {lossLog.map((entry: LossLogEntry) => (
                  <div key={entry.id} className="history-item" style={{ background: 'var(--bg-subtle)' }}>
                    <div className="history-item-header">
                      <span className="history-item-order-no">{entry.orderNo}</span>
                      <span className="history-item-date">{formatDate(entry.recordedAt)}</span>
                    </div>
                    <div className="history-item-details">
                      <div className="history-item-row">
                        <strong>{entry.itemCode}</strong> — {entry.itemName}
                      </div>
                      <div className="history-item-row">
                        Missing: <strong>{entry.missingDishQty} dishes, {entry.missingBowlQty} bowls</strong> × Dish: {formatCurrency(entry.dishMissingRate)}, Bowl: {formatCurrency(entry.bowlMissingRate)} = {' '}
                        <strong>{formatCurrency(entry.totalLossAmount)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="drawer-footer">
          <button type="button" className="btn btn-secondary w-full" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
