import { useState, useMemo, useEffect } from 'react';
import { X, Plus, Edit2, Trash2, AlertTriangle, Package, Search } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import {
  getInventory,
  getInventoryItem,
  getInventorySummaries,
  addInventory,
  updateInventory,
  deleteInventory,
  getOrders,
} from '../store';
import type { InventoryItem, InventorySummary } from '../types';

interface InventoryPageProps {
  state: ReturnType<typeof import('../store').getState>;
}

export default function InventoryPage({ state: _state }: InventoryPageProps) {
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [summaries, setSummaries] = useState<InventorySummary[]>([]);

  useEffect(() => {
    setSummaries(getInventorySummaries());
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return summaries;
    const q = search.toLowerCase();
    return summaries.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q),
    );
  }, [search, summaries]);

  const handleAddItem = (_item: InventoryItem) => {
    setAddModalOpen(false);
    setEditingItem(null);
  };

  const _onSave = (i: InventoryItem) => {
    handleAddItem(i);
    setSummaries(getInventorySummaries());
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setAddModalOpen(true);
  };

  const handleDeleteItem = async (id: string) => {
    const item = getInventoryItem(id);
    if (!item) return;
    const orders = getOrders();
    const inUse = orders.some((o) => o.status !== 'SETTLED' && o.items.some((i) => i.inventoryId === id));
    if (inUse) {
      alert(`Cannot delete "${item.name}" — it is currently out on an active order.`);
      return;
    }
    if (window.confirm(`Delete "${item.name}" (${item.code})? This cannot be undone.`)) {
      await deleteInventory(id);
      setSummaries(getInventorySummaries());
    }
  };

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">
            {summaries.length} dish & bowl SKUs · {summaries.filter((i) => i.lowStock).length} low-stock alerts
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setAddModalOpen(true)}>
          <Plus size={14} />
          Add Item
        </button>
      </div>

      {/* Search */}
      <div className="search-bar mb-4">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search by item code or name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="table-container">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Package size={48} /></div>
            <h3 className="empty-state-title">No inventory items</h3>
            <p className="empty-state-text">
              {search ? 'Try a different search term.' : 'Add your first dish or bowl to the inventory.'}
            </p>
          </div>
        ) : (
                    <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Item Code</th>
                  <th>Item Name</th>
                  <th>Total Qty</th>
                  <th>Out on Rent</th>
                  <th>Available Qty</th>
                  <th>Stock Health</th>
                  <th className="text-right">Rented Price (₹/day)</th>
                  <th className="text-right">Missing Charge (₹/pc)</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((it) => (
                  <tr key={it.id}>
                    <td>
                      <span className="inventory-item-code">{it.code}</span>
                    </td>
                    <td>
                      <div className="inventory-item-name">{it.name}</div>
                    </td>
                    <td>
                      <span className="tabular-nums">{it.totalQty}</span>
                    </td>
                    <td>
                      <span className="tabular-nums">{it.outOnRent}</span>
                    </td>
                    <td>
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>{it.availableQty}</span>
                    </td>
                    <td>
                      {it.lowStock ? (
                        <span className="low-stock-pill">
                          <AlertTriangle size={12} />
                          Low Stock
                        </span>
                      ) : (
                        <span className="badge badge-peacock" style={{ fontSize: 10 }}>
                          OK
                        </span>
                      )}
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600 }}>{formatCurrency(it.rentedPrice)}</span>
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600, color: 'var(--brand-secondary)' }}>
                        {formatCurrency(it.missingCharge)}
                      </span>
                    </td>
                    <td className="text-center">
                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', alignItems: 'center' }}>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => handleEditItem(it)}
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => handleDeleteItem(it.id)}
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
      {(addModalOpen || editingItem) && (
        <InventoryModal
          item={editingItem || undefined}
          onClose={() => {
            setAddModalOpen(false);
            setEditingItem(null);
          }}
          onSave={_onSave}
        />
      )}
    </div>
  );
}

// ===========================
// Inventory Modal
// ===========================
function InventoryModal({
  item,
  onClose,
  onSave: _onSave,
}: {
  item?: InventoryItem;
  onClose: () => void;
  onSave: (i: InventoryItem) => void;
}) {
  const [code, setCode] = useState(item?.code || '');
  const [name, setName] = useState(item?.name || '');
  const [totalQty, setTotalQty] = useState(item?.totalQty?.toString() || '100');
  const [rentedPrice, setRentedPrice] = useState(item?.rentedPrice?.toString() || '50');
  const [missingCharge, setMissingCharge] = useState(item?.missingCharge?.toString() || '300');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const existingCodes = useMemo(() => getInventory().map((it) => it.code), []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!code.trim()) errs.code = 'Item code is required';
    else if (!/^[A-Z]{2,4}-\d{2,4}$/i.test(code.trim()) && !code.trim().includes('-')) {
      errs.code = 'Use format like DSH-01 or BWL-04';
    }
    if (existingCodes.includes(code.toUpperCase()) && (!item || code.toUpperCase() !== item.code)) {
      errs.code = 'Item code must be unique';
    }
    if (!name.trim()) errs.name = 'Item name is required';
    const qty = parseInt(totalQty, 10);
    if (!totalQty || isNaN(qty) || qty < 1) errs.totalQty = 'Enter a valid quantity';
    const price = parseInt(rentedPrice, 10);
    if (!rentedPrice || isNaN(price) || price < 1) errs.rentedPrice = 'Enter a valid price';
    const missing = parseInt(missingCharge, 10);
    if (!missingCharge || isNaN(missing) || missing < 1) errs.missingCharge = 'Enter a valid charge';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (item) {
      await updateInventory(item.id, {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        totalQty: parseInt(totalQty, 10),
        rentedPrice: parseInt(rentedPrice, 10),
        missingCharge: parseInt(missingCharge, 10),
      });
      _onSave({
        id: item.id,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        totalQty: parseInt(totalQty, 10),
        availableQty: item.availableQty,
        rentedPrice: parseInt(rentedPrice, 10),
        missingCharge: parseInt(missingCharge, 10),
        createdAt: item.createdAt,
        updatedAt: new Date().toISOString(),
      });
    } else {
      const newItem = await addInventory({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        totalQty: parseInt(totalQty, 10),
        availableQty: parseInt(totalQty, 10),
        rentedPrice: parseInt(rentedPrice, 10),
        missingCharge: parseInt(missingCharge, 10),
      });
      _onSave(newItem);
    }
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{item ? 'Edit Inventory Item' : 'Add Inventory Item'}</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label" htmlFor="iCode">Item Code *</label>
            <input
              id="iCode"
              type="text"
              className={`form-input mono ${errors.code ? 'error' : ''}`}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="DSH-01"
              style={{
                fontFamily: "'Plus Jakarta Sans', monospace",
                letterSpacing: '0.02em',
                fontWeight: 600,
                color: 'var(--brand-secondary)',
              }}
            />
            {errors.code && <span className="form-error">{errors.code}</span>}
            <span className="form-hint">e.g. DSH-01, BWL-04</span>
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label" htmlFor="iName">Item Name *</label>
            <input
              id="iName"
              type="text"
              className={`form-input ${errors.name ? 'error' : ''}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Steel Thali Set"
            />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="iTotal">Total Quantity</label>
              <input
                id="iTotal"
                type="number"
                className={`form-input ${errors.totalQty ? 'error' : ''}`}
                value={totalQty}
                onChange={(e) => setTotalQty(e.target.value)}
                min={1}
              />
              {errors.totalQty && <span className="form-error">{errors.totalQty}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="iPrice">Rented Price (₹/day)</label>
              <input
                id="iPrice"
                type="number"
                className={`form-input ${errors.rentedPrice ? 'error' : ''}`}
                value={rentedPrice}
                onChange={(e) => setRentedPrice(e.target.value)}
                min={1}
                inputMode="numeric"
              />
              {errors.rentedPrice && <span className="form-error">{errors.rentedPrice}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="iMissing">Missing Charge (₹/pc)</label>
              <input
                id="iMissing"
                type="number"
                className={`form-input ${errors.missingCharge ? 'error' : ''}`}
                value={missingCharge}
                onChange={(e) => setMissingCharge(e.target.value)}
                min={1}
                inputMode="numeric"
              />
              {errors.missingCharge && <span className="form-error">{errors.missingCharge}</span>}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            <Plus size={14} />
            {item ? 'Save Changes' : 'Add Item'}
          </button>
        </div>
      </div>
    </div>
  );
}
