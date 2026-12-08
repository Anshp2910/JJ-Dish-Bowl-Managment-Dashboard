import { useState, useMemo, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { formatCurrency, parseCurrency, generateOrderNo, getInitials } from '../../lib/utils';
import {
  getCustomer,
  addCustomer,
  createOrder,
  getInventorySummaries,
  getState,
} from '../../store';
import type { Customer, InventoryItem } from '../../types';

interface SelectedItem {
  inventoryId: string;
  inventoryCode: string;
  inventoryName: string;
  rentedPrice: number;
  missingCharge: number;
  totalQty: number;
  rentedQty: number;
  days: number;
  rowTotal: number;
}

interface NewOrderModalProps {
  onClose: () => void;
}

export default function NewOrderModal({ onClose }: NewOrderModalProps) {
  // Order basics
  const [orderNo, setOrderNo] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [returnDate, setReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });

  // Inventory selection
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [inventorySearch, setInventorySearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  // Live calculation
  const days = useMemo(() => {
    if (!orderDate || !returnDate) return 1;
    const start = new Date(orderDate);
    const end = new Date(returnDate);
    return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)));
  }, [orderDate, returnDate]);

  const customers = useMemo(() => {
    const all = getState().customers;
    let list = all;
    if (customerSearch.trim()) {
      const q = customerSearch.toLowerCase();
      list = all.filter(
        (c: Customer) => c.name.toLowerCase().includes(q) || c.phone.includes(q),
      );
    }
    return list;
  }, [customerSearch]);

  const availableInventory = useMemo(() => {
    const all = getState().inventory;
    let list = all;
    if (inventorySearch.trim()) {
      const q = inventorySearch.toLowerCase();
      list = all.filter(
        (i: InventoryItem) => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q),
      );
    }
    return list.map((i: InventoryItem) => ({
      ...i,
      summary: getInventorySummaries().find((s: { id: string }) => s.id === i.id),
    }));
  }, [inventorySearch]);

  const selectedCustomer = useMemo(() => {
    if (isNewCustomer) return null;
    if (!selectedCustomerId) return null;
    return getCustomer(selectedCustomerId);
  }, [selectedCustomerId, isNewCustomer]);

  const totalRentalPrice = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + item.rowTotal, 0);
  }, [selectedItems]);

  const [advancePaid, setAdvancePaid] = useState('');
  const advanceAmount = useMemo(() => parseCurrency(advancePaid), [advancePaid]);
  const balanceDue = useMemo(() => Math.max(0, totalRentalPrice - advanceAmount), [totalRentalPrice, advanceAmount]);

  // Generate order no on mount
  useEffect(() => {
    const existing = getState().orders.map((o: { orderNo: string }) => o.orderNo);
    setOrderNo(generateOrderNo(existing));
  }, []);

  const handleAddItem = (item: InventoryItem) => {
    const summary = getInventorySummaries().find((s) => s.id === item.id);
    if (summary && selectedItems.some((s) => s.inventoryId === item.id)) return;
    const newItem: SelectedItem = {
      inventoryId: item.id,
      inventoryCode: item.code,
      inventoryName: item.name,
      rentedPrice: item.rentedPrice,
      missingCharge: item.missingCharge,
      totalQty: item.totalQty,
      rentedQty: 1,
      days,
      rowTotal: item.rentedPrice * 1 * days,
    };
    setSelectedItems([...selectedItems, newItem]);
  };

  const handleUpdateRentedQty = (inventoryId: string, qty: number) => {
    const item = selectedItems.find((i) => i.inventoryId === inventoryId);
    if (!item) return;
    const clampedQty = Math.max(1, Math.min(qty, item.totalQty));
    const rowTotal = item.rentedPrice * clampedQty * days;
    setSelectedItems(
      selectedItems.map((i) =>
        i.inventoryId === inventoryId ? { ...i, rentedQty: clampedQty, rowTotal } : i,
      ),
    );
  };

  const handleInventoryChange = (inventoryId: string, value: string) => {
    const qty = parseInt(value, 10);
    if (!isNaN(qty) && qty > 0) {
      handleUpdateRentedQty(inventoryId, qty);
    }
  };

  const getCustomerForOrder = (): Customer | null => {
    if (isNewCustomer) {
      if (!newCustomerName.trim() || !newCustomerPhone.trim()) return null;
      const existing = customers.find((c: Customer) => c.phone === newCustomerPhone.trim());
      if (existing) {
        setSelectedCustomerId(existing.id);
        setIsNewCustomer(false);
        setNewCustomerName('');
        setNewCustomerPhone('');
        setNewCustomerAddress('');
        return existing;
      }
      const newCust = addCustomer({
        name: newCustomerName.trim(),
        phone: newCustomerPhone.trim(),
        address: newCustomerAddress.trim() || 'TBD',
      });
      return newCust;
    }
    const cust = selectedCustomer;
    if (!cust) return null;
    return cust;
  };

  const handleSubmit = () => {
    const customer = getCustomerForOrder();
    if (!customer) return;
    if (selectedItems.length === 0) return;
    if (!deliveryAddress.trim()) return;

    void createOrder({
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: customer.address || deliveryAddress,
      orderDate,
      returnDate,
      items: selectedItems.map((item: SelectedItem) => ({
        inventoryId: item.inventoryId,
        inventoryCode: item.inventoryCode,
        inventoryName: item.inventoryName,
        rentedQty: item.rentedQty,
        returnedGoodQty: item.rentedQty,
        missingQty: 0,
        missingChargeRate: item.missingCharge,
      })),
      advancePaid: advanceAmount,
    });

    onClose();
  };

  const submitReady =
    ((selectedCustomer !== null ||
    (isNewCustomer && newCustomerName.trim() && newCustomerPhone.trim()) ||
    false) && selectedItems.length > 0 && deliveryAddress.trim().length > 0);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-xl">
        <div className="modal-header">
          <h2 className="modal-title">New Rental Order</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Order No */}
          <div className="form-group mb-3">
            <label className="form-label" htmlFor="orderNo">Order No</label>
            <input
              id="orderNo"
              type="text"
              className="form-input mono"
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              style={{
                fontFamily: "'Plus Jakarta Sans', monospace",
                letterSpacing: '0.02em',
                fontWeight: 600,
                fontSize: 13,
                color: 'var(--brand-secondary)',
              }}
            />
          </div>

          <div className="two-col-grid">
            {/* Left column: Customer */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Customer</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search customer by name or phone..."
                    value={customerSearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomerSearch(e.target.value)}
                    list="customer-list"
                  />
                  <datalist id="customer-list">
                    {customers.map((c: Customer) => (
                      <option key={c.id} value={`${c.name} — ${c.phone}`} />
                    ))}
                  </datalist>
                </div>
                {customerSearch && (
                  <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
                    Select a customer below, or toggle "New customer"
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isNewCustomer}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIsNewCustomer(e.target.checked)}
                    style={{ width: 14, height: 14, accentColor: 'var(--brand-primary)' }}
                  />
                  Add new customer
                </label>
              </div>

              {isNewCustomer ? (
                <div className="two-col-grid" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Customer Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={newCustomerName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCustomerName(e.target.value)}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile No *</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={newCustomerPhone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCustomerPhone(e.target.value)}
                      placeholder="10-digit number"
                      maxLength={10}
                      inputMode="numeric"
                    />
                    {newCustomerPhone.length > 0 && newCustomerPhone.length !== 10 && (
                      <span className="form-error">Enter 10-digit mobile number</span>
                    )}
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Default Address</label>
                    <textarea
                      className="form-textarea"
                      value={newCustomerAddress}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewCustomerAddress(e.target.value)}
                      placeholder="Default delivery address"
                      rows={2}
                      style={{ minHeight: 40, height: 'auto' }}
                    />
                  </div>
                </div>
              ) : selectedCustomer ? (
                <div className="bg-subtle rounded p-3" style={{ border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: 8 }}>
                    <div className="customer-avatar">{getInitials(selectedCustomer.name)}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{selectedCustomer.name}</div>
                      <a href={`tel:${selectedCustomer.phone}`} className="customer-phone-link" style={{ fontSize: 12 }}>
                        {selectedCustomer.phone}
                      </a>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {selectedCustomer.address}
                  </div>
                </div>
              ) : (
                <div className="bg-subtle rounded p-3" style={{ border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                  <div className="text-caption" style={{ marginBottom: 4 }}>No customer selected</div>
                  <div className="text-secondary" style={{ fontSize: 12 }}>Search above or check "Add new customer"</div>
                </div>
              )}
            </div>

            {/* Right column: Dates & Address */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="orderDate">Order Date</label>
                  <input
                    id="orderDate"
                    type="date"
                    className="form-input"
                    value={orderDate}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOrderDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="returnDate">Return Date</label>
                  <input
                    id="returnDate"
                    type="date"
                    className="form-input"
                    value={returnDate}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReturnDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="duration">Rental Duration (Auto-calculated)</label>
                <div
                  className="form-input"
                  style={{ background: 'var(--bg-subtle)', fontWeight: 600, color: 'var(--brand-primary)' }}
                >
                  {days} day{days !== 1 ? 's' : ''}
                </div>
                {days < 1 && <span className="form-error">Minimum 1 day rental</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="address">Delivery Address</label>
                <textarea
                  id="address"
                  className="form-textarea"
                  value={deliveryAddress}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDeliveryAddress(e.target.value)}
                  placeholder="Full event/delivery address"
                  rows={3}
                  style={{ minHeight: 80, height: 'auto' }}
                />
              </div>
            </div>
          </div>

          {/* Inventory Item Selector */}
          <div style={{ marginTop: '24px' }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 8 }}>
              Select Inventory Items
            </label>
            <div className="form-group" style={{ marginBottom: 8 }}>
              <input
                type="text"
                className="form-input"
                placeholder="Search dishes & bowls..."
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '12px', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              <div>Item Code</div>
              <div>Item Name</div>
              <div>Available Stock</div>
              <div>Rent ₹/day</div>
              <div>Missing Charge ₹/pc</div>
            </div>

            <div className="order-items-list">
              {availableInventory.map((item: InventoryItem) => {
                const selected = selectedItems.some((s) => s.inventoryId === item.id);
                return (
                  <div
                    key={item.id}
                    className={`order-item-row ${selected ? 'selected' : ''}`}
                    onClick={() => selected ? null : handleAddItem(item)}
                  >
                    <div className="order-item-check">
                      {selected && <Plus size={12} style={{ transform: 'rotate(45deg)' }} />}
                    </div>
                    <div className="order-item-info">
                      <div className="order-item-name">{item.name}</div>
                      <div className="order-item-code">{item.code}</div>
                    </div>
                    <div className="order-item-meta">
                      <span className="order-item-stock">
                        {item.totalQty} / {item.availableQty}
                      </span>
                      <span className="order-item-price">₹{item.rentedPrice}</span>
                      <span className="order-item-price" style={{ color: 'var(--brand-secondary)' }}>
                        ₹{item.missingCharge}
                      </span>
                    </div>
                  </div>
                );
              })}

              {availableInventory.length === 0 && (
                <div className="text-center py-4 text-secondary" style={{ fontSize: 13 }}>
                  No inventory items match your search.
                </div>
              )}
            </div>

            {/* Selected items with quantity controls */}
            {selectedItems.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <div className="text-caption" style={{ marginBottom: '8px' }}>
                  Selected Items — adjust quantities (max {days} days)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <div>Item</div>
                  <div>Rented Qty</div>
                  <div>Days</div>
                  <div>Rate ₹/day</div>
                  <div>Row Total ₹</div>
                </div>
                {selectedItems.map((item: SelectedItem) => (
                  <div
                    key={item.inventoryId}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 80px 80px 120px',
                      gap: '12px',
                      padding: '10px 12px',
                      background: 'var(--bg-subtle)',
                      borderRadius: 8,
                      border: '1px solid var(--border-subtle)',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>{item.inventoryName}</div>
                      <div className="inventory-item-code" style={{ fontSize: 11 }}>{item.inventoryCode}</div>
                    </div>
                    <div>
                      <input
                        type="number"
                        className="form-input"
                        value={item.rentedQty}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInventoryChange(item.inventoryId, e.target.value)}
                        min={1}
                        max={item.totalQty}
                        style={{ height: 36, textAlign: 'center' }}
                      />
                      <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                        Max: {item.totalQty}
                      </div>
                      {item.rentedQty > item.totalQty && (
                        <span className="form-error" style={{ fontSize: 10, display: 'block' }}>
                          Exceeds available stock
                        </span>
                      )}
                    </div>
                    <div className="tabular-nums" style={{ textAlign: 'center', fontWeight: 600, color: 'var(--brand-primary)' }}>
                      {item.days}
                    </div>
                    <div className="tabular-nums" style={{ textAlign: 'right' }}>
                      ₹{item.rentedPrice}
                    </div>
                    <div className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600, fontFamily: "'Fraunces', serif" }}>
                      {formatCurrency(item.rowTotal)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Calculation Footer */}
        <div className="modal-footer" style={{ borderTop: 'none', padding: 0, margin: 0 }}>
          <div className="calc-footer" style={{ margin: '16px' }}>
            <div className="calc-footer-row">
              <span className="calc-footer-label">Total Rental Price ({selectedItems.length} items × ₹/day × {days}d)</span>
              <span className="calc-footer-value tabular-nums">{formatCurrency(totalRentalPrice)}</span>
            </div>
            <div className="calc-footer-row">
              <span className="calc-footer-label">Less: Advance Paid</span>
              <input
                type="text"
                className="form-input"
                value={advancePaid}
                onChange={(e) => setAdvancePaid(e.target.value)}
                placeholder="0"
                style={{ width: 120, textAlign: 'right', fontWeight: 600 }}
                inputMode="numeric"
              />
            </div>
            <div className="calc-footer-row balance">
              <span className="calc-footer-label" style={{ fontWeight: 600, color: 'var(--brand-primary)' }}>
                Balance Due
              </span>
              <span className="calc-footer-value tabular-nums" style={{ fontFamily: "'Fraunces', serif", fontSize: 20 }}>
                {formatCurrency(balanceDue)}
              </span>
            </div>
          </div>
        </div>

          <div
          className="modal-footer"
          style={{ padding: '16px 24px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {selectedItems.length > 0 && (
              <span>
                {selectedItems.reduce((sum, i: SelectedItem) => sum + i.rentedQty, 0)} pcs across {selectedItems.length} items
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={!submitReady}
              style={{ opacity: submitReady ? 1 : 0.5 }}
            >
              <Plus size={14} />
              Create Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
