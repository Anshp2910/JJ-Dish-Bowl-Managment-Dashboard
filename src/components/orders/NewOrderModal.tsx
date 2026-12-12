// ===========================
// New Order Modal — customer + inventory selector with live pricing
// ===========================

"use client";

import { useMemo, useState } from 'react';
import {
  Plus,
  Minus,
  X,
  Search,
  UserPlus,
  Check,
  ChevronDown,
  Trash2,
} from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPhone,
  getInitials,
  generateOrderNo,
  isValidPhone,
  parseCurrency,
  rentalDaysBetween,
  todayDateInputValue,
} from '../../lib/utils';
import {
  useStoreData,
  getCustomers,
  getOrders,
  getInventorySummaries,
  addCustomer,
  createOrder,
} from '../../store';
import { useToast } from '../../lib/useToast';
import Modal from '../ui/Modal';
import type { InventorySummary } from '../../types';

interface NewOrderModalProps {
  onClose: () => void;
}

interface DraftLine {
  inventoryId: string;
  dishQty: number;
  bowlQty: number;
}

export default function NewOrderModal({ onClose }: NewOrderModalProps) {
  const customers = useStoreData(getCustomers);
  const inventory = useStoreData(getInventorySummaries);
  const existingOrderNos = useStoreData(() => getOrders().map((o) => o.orderNo));
  const toast = useToast();

  const [orderNo, setOrderNo] = useState(() => generateOrderNo(existingOrderNos));
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [comboOpen, setComboOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const [orderDate, setOrderDate] = useState(todayDateInputValue());
  const [returnDate, setReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [advance, setAdvance] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const days = useMemo(() => rentalDaysBetween(orderDate, returnDate), [orderDate, returnDate]);
  const datesValid = new Date(returnDate).getTime() > new Date(orderDate).getTime();

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId],
  );

  const customerResults = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    const list = q
      ? customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
      : customers;
    return list.slice(0, 6);
  }, [customers, customerQuery]);

  const availableInventory = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    return inventory
      .filter((i) => !q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [inventory, inventoryQuery]);

  const lineDetails = useMemo(
    () =>
      lines.map((line) => {
        const item = inventory.find((i) => i.id === line.inventoryId)!;
        // Rental charge uses dish quantity only. Bowls are issued at ₹0 rental
        // and tracked separately for stock + missing-bowl penalty on return.
        const rowTotal = line.dishQty * item.combinedRatePerPc * days;
        return { line, item, rowTotal };
      }),
    [lines, inventory, days],
  );

  const totalRentalPrice = useMemo(
    () => lineDetails.reduce((sum, l) => sum + l.rowTotal, 0),
    [lineDetails],
  );
  const advanceAmount = parseCurrency(advance);
  const balanceDue = Math.max(0, totalRentalPrice - advanceAmount);

  const qtyErrorFor = (item: InventorySummary, dishQty: number, bowlQty: number): string | null => {
    if ((!Number.isInteger(dishQty) || dishQty < 0) && (!Number.isInteger(bowlQty) || bowlQty < 0)) return 'Enter valid quantities';
    if (dishQty > item.dishQty) return `Only ${item.dishQty} dishes available`;
    if (bowlQty > item.bowlQty) return `Only ${item.bowlQty} bowls available`;
    if (dishQty === 0 && bowlQty === 0) return 'At least one dish or bowl required';
    return null;
  };

  const toggleItem = (item: InventorySummary) => {
    setErrors((prev) => ({ ...prev, items: '' }));
    const exists = lines.some((l) => l.inventoryId === item.id);
    if (exists) {
      setLines(lines.filter((l) => l.inventoryId !== item.id));
    } else if (item.dishQty > 0 || item.bowlQty > 0) {
      setLines([...lines, { inventoryId: item.id, dishQty: item.dishQty > 0 ? 1 : 0, bowlQty: item.dishQty === 0 && item.bowlQty > 0 ? 1 : 0 }]);
    }
  };

  const setLineDishQty = (inventoryId: string, dishQty: number) => {
    setLines(lines.map((l) => (l.inventoryId === inventoryId ? { ...l, dishQty } : l)));
  };

  const setLineBowlQty = (inventoryId: string, bowlQty: number) => {
    setLines(lines.map((l) => (l.inventoryId === inventoryId ? { ...l, bowlQty } : l)));
  };

  const handleSubmit = async () => {
    // --- validation (mirrors the server contract) ---
    const next: Record<string, string> = {};

    const trimmedNo = orderNo.trim().toUpperCase();
    if (!trimmedNo) next.orderNo = 'Order number is required';
    else if (!/^ORD-\d{3,}$/.test(trimmedNo)) next.orderNo = 'Use format ORD-1029';
    else if (existingOrderNos.includes(trimmedNo)) next.orderNo = 'This order number is already used';

    if (customerMode === 'existing' && !selectedCustomerId) {
      next.customer = 'Select a customer or add a new one';
    }
    if (customerMode === 'new') {
      if (!newName.trim()) next.newName = 'Customer name is required';
      if (!isValidPhone(newPhone)) next.newPhone = 'Enter a valid 10-digit mobile number';
    }
    if (!deliveryAddress.trim()) next.deliveryAddress = 'Delivery address is required';
    if (!datesValid) next.returnDate = 'Return date must be after the order date';
    if (lines.length === 0) next.items = 'Add at least one item';
    else {
      for (const l of lineDetails) {
        const qtyErr = qtyErrorFor(l.item, l.line.dishQty, l.line.bowlQty);
        if (qtyErr) {
          next.items = `Check quantities — ${l.item.code} ${qtyErr}`;
          break;
        }
      }
    }
    if (advanceAmount > totalRentalPrice) next.advance = 'Advance cannot exceed the rental total';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);

    let customerId = selectedCustomerId;
    if (customerMode === 'new') {
      const created = await addCustomer({ name: newName, phone: newPhone, address: newAddress });
      if (!created.ok) {
        setSaving(false);
        const errorResult = created as { ok: false; error: string };
        setErrors({ newName: errorResult.error });
        return;
      }
      customerId = created.data.id;
    }

    const result = await createOrder({
      orderNo: trimmedNo,
      customerId,
      customerName: customerMode === 'new' ? newName.trim() : (selectedCustomer?.name ?? ''),
      customerPhone: customerMode === 'new' ? newPhone : (selectedCustomer?.phone ?? ''),
      customerAddress: deliveryAddress,
      orderDate,
      returnDate,
      items: lines.map((l) => ({ inventoryId: l.inventoryId, rentedDishQty: l.dishQty, rentedBowlQty: l.bowlQty })),
      advancePaid: advanceAmount,
    });
    setSaving(false);

    if (result.ok) {
      toast.success(
        `Order ${result.data.orderNo} created`,
        `${formatCurrency(result.data.grandTotal)} · ${result.data.durationDays}-day rental · stock updated`,
      );
      onClose();
    } else {
      const errorResult = result as { ok: false; error: string };
      setErrors({ form: errorResult.error });
    }
  };

  const canSubmit =
    !saving &&
    (customerMode === 'existing' ? Boolean(selectedCustomerId) : Boolean(newName.trim() && isValidPhone(newPhone))) &&
    deliveryAddress.trim().length > 0 &&
    datesValid &&
    lines.length > 0 &&
    lineDetails.every((l) => !qtyErrorFor(l.item, l.line.dishQty, l.line.bowlQty)) &&
    advanceAmount <= totalRentalPrice;

  return (
    <Modal
      title="New Rental Order"
      onClose={onClose}
      size="xl"
      footer={
        <>
          <div className="modal-footer-note">
            {lines.length > 0
              ? `${lineDetails.reduce((sum, l) => sum + l.line.dishQty + l.line.bowlQty, 0)} pcs · ${lines.length} item type${lines.length > 1 ? 's' : ''} · ${days} day${days > 1 ? 's' : ''}`
              : 'No items selected yet'}
          </div>
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={!canSubmit}
              style={{ opacity: canSubmit ? 1 : 0.55 }}
            >
              <Check size={14} />
              {saving ? 'Creating…' : 'Create Order'}
            </button>
          </div>
        </>
      }
    >
      {/* ============ Order & customer details ============ */}
      <div className="section-label">Order & Customer Details</div>
      <div className="two-col-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="orderNo">Order No</label>
            <input
              id="orderNo"
              type="text"
              className={`form-input mono ${errors.orderNo ? 'error' : ''}`}
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              autoComplete="off"
            />
            {errors.orderNo && <span className="form-error">{errors.orderNo}</span>}
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <span className="form-label">Customer</span>
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setCustomerMode(customerMode === 'existing' ? 'new' : 'existing');
                  setErrors({});
                }}
              >
                <UserPlus size={13} />
                {customerMode === 'existing' ? 'New customer' : 'Pick existing'}
              </button>
            </div>

            {customerMode === 'existing' ? (
              <>
                {selectedCustomer ? (
                  <div className="selected-customer">
                    <div className="customer-avatar" aria-hidden="true">
                      {getInitials(selectedCustomer.name)}
                    </div>
                    <div className="selected-customer-body">
                      <div className="selected-customer-name">{selectedCustomer.name}</div>
                      <a href={`tel:${selectedCustomer.phone}`} className="customer-phone-link" style={{ fontSize: 12 }}>
                        {formatPhone(selectedCustomer.phone)}
                      </a>
                      <div className="selected-customer-address">{selectedCustomer.address || 'No address on file'}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSelectedCustomerId('')}
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="combo-box">
                    <div className="search-bar">
                      <Search size={16} className="search-icon" />
                      <input
                        type="text"
                        className="search-input"
                        placeholder="Search customer by name or phone..."
                        value={customerQuery}
                        onChange={(e) => {
                          setCustomerQuery(e.target.value);
                          setComboOpen(true);
                        }}
                        onFocus={() => setComboOpen(true)}
                        onBlur={() => window.setTimeout(() => setComboOpen(false), 150)}
                        aria-label="Search customers"
                      />
                      <ChevronDown size={14} className="search-icon" />
                    </div>
                    {comboOpen && (
                      <div className="combo-options" role="listbox">
                        {customerResults.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className="combo-option"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setSelectedCustomerId(c.id);
                              setComboOpen(false);
                              setCustomerQuery('');
                              setDeliveryAddress(c.address);
                              setErrors((prev) => ({ ...prev, customer: '' }));
                            }}
                          >
                            <span className="combo-option-name">{c.name}</span>
                            <span className="combo-option-meta">{formatPhone(c.phone)}</span>
                          </button>
                        ))}
                        {customerResults.length === 0 && (
                          <div className="combo-empty">No customers match — add a new one.</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {errors.customer && <span className="form-error">{errors.customer}</span>}
              </>
            ) : (
              <div className="two-col-grid" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="ncName">Customer Name *</label>
                  <input
                    id="ncName"
                    type="text"
                    className={`form-input ${errors.newName ? 'error' : ''}`}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Full name"
                  />
                  {errors.newName && <span className="form-error">{errors.newName}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ncPhone">Mobile No *</label>
                  <input
                    id="ncPhone"
                    type="tel"
                    className={`form-input ${errors.newPhone ? 'error' : ''}`}
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit number"
                    maxLength={10}
                    inputMode="numeric"
                  />
                  {errors.newPhone && <span className="form-error">{errors.newPhone}</span>}
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label" htmlFor="ncAddress">Default Address</label>
                  <textarea
                    id="ncAddress"
                    className="form-textarea"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Customer's default address"
                    rows={2}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group-row">
            <div className="form-group">
              <label className="form-label" htmlFor="orderDate">Order Date</label>
              <input
                id="orderDate"
                type="date"
                className="form-input"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="returnDate">Return Date</label>
              <input
                id="returnDate"
                type="date"
                className={`form-input ${errors.returnDate ? 'error' : ''}`}
                value={returnDate}
                min={orderDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
              {errors.returnDate && <span className="form-error">{errors.returnDate}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Rental Duration (auto-calculated)</label>
            <div className="duration-display tabular-nums">
              {days} day{days !== 1 ? 's' : ''}
              <span className="duration-hint">minimum 1 day</span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="deliveryAddress">Delivery Address</label>
            <textarea
              id="deliveryAddress"
              className={`form-textarea ${errors.deliveryAddress ? 'error' : ''}`}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Full event/delivery address"
              rows={3}
            />
            {errors.deliveryAddress && <span className="form-error">{errors.deliveryAddress}</span>}
          </div>
        </div>
      </div>

      {/* ============ Inventory selector ============ */}
      <div className="section-label mt-4">Select Inventory Items</div>
      <div className="search-bar mb-3">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search dishes & bowls by code or name..."
          value={inventoryQuery}
          onChange={(e) => setInventoryQuery(e.target.value)}
          aria-label="Search inventory"
        />
      </div>

      <div className="picker-header">
        <span>Item Code</span>
        <span>Item Name</span>
        <span className="text-right">Avail. Dishes</span>
        <span className="text-right">Avail. Bowls</span>
        <span className="text-right">Rate ₹/day</span>
        <span className="text-right">Dish Miss ₹</span>
        <span className="text-right">Bowl Miss ₹</span>
        <span className="text-center">Add</span>
      </div>
      <div className="order-items-list">
        {availableInventory.map((item) => {
          const selected = lines.some((l) => l.inventoryId === item.id);
          const outOfStock = item.dishQty === 0 && item.bowlQty === 0;
          return (
            <div
              key={item.id}
              className={`order-item-row ${selected ? 'selected' : ''} ${outOfStock ? 'disabled' : ''}`}
            >
              <span className="inventory-item-code">{item.code}</span>
              <div className="order-item-info">
                <div className="order-item-name">{item.name}</div>
                <div className="order-item-code">{item.code} · D:{item.dishQty} B:{item.bowlQty}</div>
              </div>
              <span
                className="text-right tabular-nums order-item-stock"
                style={{ color: item.dishQty === 0 ? 'var(--badge-kumkum)' : undefined }}
              >
                D: {item.dishQty}
              </span>
              <span className="text-right tabular-nums order-item-stock" style={{ color: item.bowlQty === 0 ? 'var(--badge-kumkum)' : undefined }}>
                B: {item.bowlQty}
              </span>
              <span className="text-right tabular-nums order-item-price">{formatCurrency(item.combinedRatePerPc)}</span>
              <span className="text-right tabular-nums order-item-price" style={{ color: 'var(--brand-primary)' }}>
                D: {formatCurrency(item.dishMissingRate)}
              </span>
              <span className="text-right tabular-nums order-item-price" style={{ color: 'var(--brand-secondary)' }}>
                B: {formatCurrency(item.bowlMissingRate)}
              </span>
              <div className="text-center">
                <button
                  type="button"
                  className={`btn btn-sm ${selected ? 'btn-secondary' : 'btn-peacock'}`}
                  onClick={() => toggleItem(item)}
                  disabled={outOfStock && !selected}
                  aria-label={selected ? `Remove ${item.name}` : `Add ${item.name}`}
                >
                  {selected ? <X size={13} /> : <Plus size={13} />}
                  {selected ? 'Remove' : 'Add'}
                </button>
              </div>
            </div>
          );
        })}
        {availableInventory.length === 0 && (
          <div className="combo-empty" style={{ padding: '16px' }}>
            No inventory items match your search.
          </div>
        )}
      </div>
      {errors.items && <div className="form-error mt-2">{errors.items}</div>}

      {/* ============ Selected items with live pricing ============ */}
      {lineDetails.length > 0 && (
        <div className="selected-items-panel">
          <div className="selected-items-header">
            <span>Selected Items</span>
            <span className="text-caption">Dish Qty × ₹/day × {days} day{days > 1 ? 's' : ''} · Bowls at ₹0 rental</span>
          </div>
          {lineDetails.map(({ line, item, rowTotal }) => {
            const qtyError = qtyErrorFor(item, line.dishQty, line.bowlQty);
            return (
              <div key={line.inventoryId} className={`selected-item-row ${qtyError ? 'has-error' : ''}`}>
                <div className="selected-item-name">
                  <span className="inventory-item-code">{item.code}</span>
                  <span>{item.name}</span>
                </div>
                <div className="qty-stepper" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label className="form-label" style={{ fontSize: '10px', fontWeight: 500 }}>Dishes</label>
                    <div className="qty-stepper">
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => setLines(lines.map((l) => l.inventoryId === line.inventoryId ? { ...l, dishQty: Math.max(0, l.dishQty - 1) } : l))}
                        aria-label="Decrease dish quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        type="number"
                        className="qty-input tabular-nums"
                        value={line.dishQty}
                        min={0}
                        max={item.dishQty}
                        onChange={(e) => setLines(lines.map((l) => l.inventoryId === line.inventoryId ? { ...l, dishQty: parseInt(e.target.value, 10) || 0 } : l))}
                        aria-label={`Dish quantity for ${item.name}`}
                      />
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => setLines(lines.map((l) => l.inventoryId === line.inventoryId ? { ...l, dishQty: Math.min(item.dishQty, l.dishQty + 1) } : l))}
                        aria-label="Increase dish quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label className="form-label" style={{ fontSize: '10px', fontWeight: 500 }}>Bowls</label>
                    <div className="qty-stepper">
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => setLines(lines.map((l) => l.inventoryId === line.inventoryId ? { ...l, bowlQty: Math.max(0, l.bowlQty - 1) } : l))}
                        aria-label="Decrease bowl quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        type="number"
                        className="qty-input tabular-nums"
                        value={line.bowlQty}
                        min={0}
                        max={item.bowlQty}
                        onChange={(e) => setLines(lines.map((l) => l.inventoryId === line.inventoryId ? { ...l, bowlQty: parseInt(e.target.value, 10) || 0 } : l))}
                        aria-label={`Bowl quantity for ${item.name}`}
                      />
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => setLines(lines.map((l) => l.inventoryId === line.inventoryId ? { ...l, bowlQty: Math.min(item.bowlQty, l.bowlQty + 1) } : l))}
                        aria-label="Increase bowl quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
                <span className="selected-item-rate tabular-nums">
                  {formatCurrency(item.combinedRatePerPc)}/day
                  <span className="selected-item-sub">max D:{item.dishQty} B:{item.bowlQty}</span>
                </span>
                <span className="selected-item-total tabular-nums">{formatCurrency(rowTotal)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => toggleItem(item)}
                  aria-label={`Remove ${item.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ============ Live calculation ============ */}
      <div className="calc-footer mt-4">
        <div className="calc-footer-row">
          <span className="calc-footer-label">
            Total Rental Price (Dish Qty × ₹/day × {days}d)
          </span>
          <span className="calc-footer-value tabular-nums">{formatCurrency(totalRentalPrice)}</span>
        </div>
        <div className="calc-footer-row">
          <span className="calc-footer-label">Advance Paid (optional)</span>
          <div className="calc-footer-input-wrap">
            <span className="calc-footer-prefix">₹</span>
            <input
              type="text"
              className={`form-input ${errors.advance ? 'error' : ''}`}
              value={advance}
              onChange={(e) => setAdvance(e.target.value)}
              placeholder="0"
              inputMode="numeric"
              aria-label="Advance paid"
              style={{ width: 140, textAlign: 'right', fontWeight: 600 }}
            />
          </div>
        </div>
        {errors.advance && <div className="form-error">{errors.advance}</div>}
        <div className="calc-footer-row balance">
          <span className="calc-footer-label" style={{ fontWeight: 600, color: 'var(--brand-primary)' }}>
            Balance Due
          </span>
          <span className="calc-footer-value tabular-nums" style={{ fontSize: 20 }}>
            {formatCurrency(balanceDue)}
          </span>
        </div>
        {datesValid && (
          <div className="calc-footer-note">
            Rental charged on Dish Qty only · Bowls tracked for stock & missing return
          </div>
        )}
      </div>

      {errors.form && (
        <div className="form-error mt-3" role="alert">
          {errors.form}
        </div>
      )}
    </Modal>
  );
}