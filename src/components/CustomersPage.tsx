import { useState, useMemo, useEffect } from 'react';
import { X, Plus, Phone, MapPin, Eye, Trash2, Edit2 } from 'lucide-react';
import { formatCurrency, getInitials, formatDate } from '../lib/utils';
import {
  getCustomerSummaries,
  getCustomer,
  addCustomer,
  updateCustomer,
  deleteCustomer,
  getOrders,
  getLossLogSync,
} from '../store';
import type { Customer, CustomerSummary, LossLogEntry, RentalOrder } from '../types';

interface CustomersPageProps {
  state: ReturnType<typeof import('../store').getState>;
}

export default function CustomersPage({ state: _state }: CustomersPageProps) {
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [drawerCustomer, setDrawerCustomer] = useState<CustomerSummary | null>(null);
  const [summaries, setSummaries] = useState<CustomerSummary[]>([]);

  useEffect(() => {
    getCustomerSummaries().then(setSummaries).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return summaries;
    const q = search.toLowerCase();
    return summaries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.address.toLowerCase().includes(q),
    );
  }, [search, summaries]);

  const handleAddCustomer = (_customer: Customer) => {
    setAddModalOpen(false);
    setEditingCustomer(null);
  };

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setAddModalOpen(true);
  };

  const handleDeleteCustomer = async (id: string) => {
    if (window.confirm('Delete this customer? Existing non-settled orders will block deletion.')) {
      await deleteCustomer(id);
      getCustomerSummaries().then(setSummaries).catch(() => {});
    }
  };

  const handleDrawerOpen = (summary: CustomerSummary) => {
    setDrawerCustomer(summary);
  };

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">
            {summaries.length} registered customers · {summaries.filter((c) => c.totalOrders > 0).length} with orders
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setAddModalOpen(true)}>
          <Plus size={14} />
          Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="search-bar mb-4">
        <Phone size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search by name, phone, or address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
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
                  <th style={{ width: 40 }}></th>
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
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-avatar">{getInitials(customer.name)}</div>
                    </td>
                    <td>
                      <div className="customer-name-cell">
                        <div className="customer-avatar">{getInitials(customer.name)}</div>
                        <span style={{ fontWeight: 500 }}>{customer.name}</span>
                      </div>
                    </td>
                    <td>
                      <a href={`tel:${customer.phone}`} className="customer-phone-link">
                        {customer.phone}
                      </a>
                    </td>
                    <td style={{ maxWidth: 200 }} className="truncate" title={customer.address}>
                      {customer.address}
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
                        <span style={{ color: 'var(--badge-peacock)', fontWeight: 500 }}>
                          Settled
                        </span>
                      )}
                    </td>
                    <td className="text-center">
                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', alignItems: 'center' }}>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => handleDrawerOpen(customer)}
                          title="View history"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => handleEditCustomer(getCustomer(customer.id) || ({} as Customer))}
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => handleDeleteCustomer(customer.id)}
                          title="Delete"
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

      {/* Add/Edit Modal */}
      {(addModalOpen || editingCustomer) && (
        <CustomerModal
          customer={editingCustomer || undefined}
          onClose={() => {
            setAddModalOpen(false);
            setEditingCustomer(null);
          }}
          onSave={handleAddCustomer}
        />
      )}

      {/* Drawer */}
      {drawerCustomer && (
        <CustomerDrawer
          customer={drawerCustomer}
          onClose={() => setDrawerCustomer(null)}
        />
      )}
    </div>
  );
}

// ===========================
// Customer Modal
// ===========================
function CustomerModal({
  customer,
  onClose,
  onSave: _onSave,
}: {
  customer?: Customer;
  onClose: () => void;
  onSave: (c: Customer) => void;
}) {
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Name is required';
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) errs.phone = 'Enter 10-digit mobile number';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (customer) {
      await updateCustomer(customer.id, { name: name.trim(), phone: digitsOnly(phone), address: address.trim() });
    } else {
      await addCustomer({ name: name.trim(), phone: digitsOnly(phone), address: address.trim() });
    }
    _onSave(customer || {
      id: crypto.randomUUID(),
      name: name.trim(),
      phone: digitsOnly(phone),
      address: address.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const digitsOnly = (v: string) => v.replace(/\D/g, '').slice(0, 10);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{customer ? 'Edit Customer' : 'Add Customer'}</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group" style={{ marginBottom: '16px' }}>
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

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label" htmlFor="cPhone">Mobile Number *</label>
            <input
              id="cPhone"
              type="tel"
              className={`form-input ${errors.phone ? 'error' : ''}`}
              value={phone}
              onChange={(e) => setPhone(digitsOnly(e.target.value))}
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
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            <Plus size={14} />
            {customer ? 'Save Changes' : 'Add Customer'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Customer Drawer
// ===========================
function CustomerDrawer({
  customer,
  onClose,
}: {
  customer: CustomerSummary;
  onClose: () => void;
}) {
  const [orders, setOrders] = useState<RentalOrder[]>([]);

    useEffect(() => {
    const allOrders = getOrders();
    setOrders(allOrders.filter((o) => o.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }, [customer.id]);

  const lossLog = getLossLogSync()
    .filter((l: LossLogEntry) => l.customerId === customer.id)
    .sort((a: LossLogEntry, b: LossLogEntry) => b.recordedAt.localeCompare(a.recordedAt));

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2 className="drawer-title">{customer.name}</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>

        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <a href={`tel:${customer.phone}`} className="customer-phone-link" style={{ fontSize: 14, fontWeight: 600 }}>
              <Phone size={14} />
              {customer.phone}
            </a>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: 'var(--text-secondary)', fontSize: 13 }}>
            <MapPin size={14} />
            <span>{customer.address}</span>
          </div>
          <div style={{ display: 'flex', gap: '20px', marginTop: '8px', fontSize: 12, color: 'var(--text-secondary)' }}>
            <span>Total orders: <strong style={{ color: 'var(--text-primary)' }}>{customer.totalOrders}</strong></span>
            <span>Total business: <strong className="tabular-nums">{formatCurrency(customer.totalBusinessValue)}</strong></span>
            {customer.pendingDues > 0 && (
              <span style={{ color: 'var(--badge-kumkum)' }}>Pending: <strong className="tabular-nums">{formatCurrency(customer.pendingDues)}</strong></span>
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
              {orders.map((order) => (
                <div key={order.id} className="history-item">
                  <div className="history-item-header">
                    <span className="history-item-order-no">{order.orderNo}</span>
                    <span className="history-item-date">{formatDate(order.orderDate)} → {formatDate(order.returnDate)}</span>
                  </div>
                  <div className="history-item-details">
                    <div className="history-item-row">
                      <strong>{order.durationDays}</strong> day order · {order.items.length} item types
                    </div>
                    {order.items.slice(0, 3).map((item) => (
                      <div key={item.inventoryId} className="history-item-row">
                        {item.inventoryCode}: {item.rentedQty} pcs
                        {item.missingQty > 0 && (
                          <span className="badge badge-kumkum" style={{ marginLeft: 4, fontSize: 9, padding: '1px 4px' }}>
                            {item.missingQty} missing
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
                    <span className="history-item-total-value tabular-nums">{formatCurrency(order.grandTotal)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                    <span className={`history-item-status-badge ${order.status === 'SETTLED' ? 'settled' : order.status === 'RETURNED_UNPAID' ? 'partial' : 'active'}`}>
                      {order.status}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {order.advancePaid > 0 && <span style={{ color: 'var(--text-secondary)' }}>Advance ₹{formatCurrency(order.advancePaid)}</span>}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Missing / Damaged Item History */}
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
                        Missing: <strong>{entry.missingQty} pcs</strong> × ₹{entry.missingChargeRate} = <strong>{formatCurrency(entry.totalLossAmount)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="drawer-footer">
          <button className="btn btn-secondary w-full" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function Users({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
