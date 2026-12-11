// ===========================
// Inventory — full CRUD for dishes & bowls
// ===========================

"use client";

import { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  TriangleAlert,
  Package,
  Search,
} from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import {
  useStoreData,
  getInventorySummaries,
  getInventoryItem,
  addInventory,
  updateInventory,
  deleteInventory,
} from '../store';
import { useToast } from '../lib/useToast';
import Modal from './ui/Modal';
import ConfirmDialog from './ui/ConfirmDialog';
import type { InventoryItem, InventorySummary } from '../types';

export default function InventoryPage() {
  const summaries = useStoreData(getInventorySummaries);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<InventoryItem | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventorySummary | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return summaries;
    const q = search.trim().toLowerCase();
    return summaries.filter((i) => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q));
  }, [summaries, search]);

  const lowStockCount = summaries.filter((i) => i.lowStock).length;

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">
            {summaries.length} dish & bowl SKUs · {lowStockCount} low-stock alert{lowStockCount === 1 ? '' : 's'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={14} />
          Add Item
        </button>
      </div>

      <div className="search-bar mb-4">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search by item code or name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search inventory"
        />
      </div>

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
                  <th className="text-right">Total Qty</th>
                  <th className="text-right">Out on Rent</th>
                  <th className="text-right">Available Qty</th>
                  <th>Stock Health</th>
                  <th className="text-right">Rented Price (₹/day)</th>
                  <th className="text-right">Missing Charge (₹/pc)</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="inventory-item-code">{item.code}</span>
                    </td>
                    <td>
                      <span className="inventory-item-name">{item.name}</span>
                    </td>
                    <td className="text-right tabular-nums">{item.totalQty}</td>
                    <td className="text-right tabular-nums">{item.outOnRent}</td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600 }}>{item.availableQty}</span>
                    </td>
                    <td>
                      {item.lowStock ? (
                        <span className="low-stock-pill">
                          <TriangleAlert size={12} />
                          Low Stock
                        </span>
                      ) : (
                        <span className="badge badge-peacock" style={{ fontSize: 10 }}>
                          OK
                        </span>
                      )}
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600 }}>{formatCurrency(item.rentedPrice)}</span>
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600, color: 'var(--brand-secondary)' }}>
                        {formatCurrency(item.missingCharge)}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => {
                            const raw = getInventoryItem(item.id);
                            if (raw) setEditing(raw);
                          }}
                          title="Edit item"
                          aria-label={`Edit ${item.name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete item"
                          aria-label={`Delete ${item.name}`}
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
        <InventoryModal
          item={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.name}?`}
          confirmLabel="Delete item"
          message={
            deleteTarget.outOnRent > 0
              ? `${deleteTarget.outOnRent} pcs of ${deleteTarget.code} are currently out on rental orders. Items out on active orders cannot be deleted.`
              : `${deleteTarget.code} (${deleteTarget.name}) will be permanently removed from the godown ledger. This cannot be undone.`
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const target = deleteTarget;
            setDeleteTarget(null);
            const result = await deleteInventory(target.id);
            if (result.ok) toast.success('Item deleted', `${target.name} was removed.`);
            else {
              const errorResult = result as { ok: false; error: string };
              toast.error('Cannot delete item', errorResult.error);
            }
          }}
        />
      )}
    </div>
  );
}

// ===========================
// Add / Edit inventory modal
// ===========================

function InventoryModal({
  item,
  onClose,
}: {
  item?: InventoryItem;
  onClose: () => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState(item?.code || '');
  const [name, setName] = useState(item?.name || '');
  const [totalQty, setTotalQty] = useState(item ? String(item.totalQty) : '');
  const [rentedPrice, setRentedPrice] = useState(item ? String(item.rentedPrice) : '');
  const [missingCharge, setMissingCharge] = useState(item ? String(item.missingCharge) : '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const outOnRent = item ? item.totalQty - item.availableQty : 0;

  const handleSubmit = async () => {
    const next: Record<string, string> = {};
    if (!code.trim()) next.code = 'Item code is required';
    else if (!/^[A-Z]{2,4}-\d{2,4}$/.test(code.trim().toUpperCase())) {
      next.code = 'Use format like DSH-01 or BWL-04';
    }
    if (!name.trim()) next.name = 'Item name is required';
    const qty = Number(totalQty);
    if (!totalQty.trim() || !Number.isInteger(qty) || qty < 1) next.totalQty = 'Enter a valid quantity';
    else if (qty < outOnRent) next.totalQty = `Cannot be below ${outOnRent} pcs out on rent`;
    const price = Number(rentedPrice);
    if (!rentedPrice.trim() || !Number.isFinite(price) || price < 1) next.rentedPrice = 'Enter a valid price';
    const missing = Number(missingCharge);
    if (!missingCharge.trim() || !Number.isFinite(missing) || missing < 1) {
      next.missingCharge = 'Enter a valid charge';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    const payload = {
      code,
      name,
      totalQty: qty,
      rentedPrice: price,
      missingCharge: missing,
    };
    const result = item ? await updateInventory(item.id, payload) : await addInventory(payload);
    setSaving(false);

    if (result.ok) {
      toast.success(item ? `${result.data.name} updated` : `${result.data.name} added to inventory`);
      onClose();
    } else {
      // TypeScript needs explicit type guard for discriminated union
      const errorResult = result as { ok: false; error: string };
      setErrors({ form: errorResult.error });
    }
  };

  return (
    <Modal
      title={item ? 'Edit Inventory Item' : 'Add Inventory Item'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : item ? 'Save Changes' : 'Add Item'}
          </button>
        </>
      }
    >
      <div className="form-group mb-3">
        <label className="form-label" htmlFor="iCode">Item Code *</label>
        <input
          id="iCode"
          type="text"
          className={`form-input mono ${errors.code ? 'error' : ''}`}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="DSH-01"
          autoComplete="off"
        />
        {errors.code ? (
          <span className="form-error">{errors.code}</span>
        ) : (
          <span className="form-hint">e.g. DSH-01, BWL-04 — must be unique</span>
        )}
      </div>

      <div className="form-group mb-3">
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
            inputMode="numeric"
          />
          {errors.totalQty ? (
            <span className="form-error">{errors.totalQty}</span>
          ) : (
            item && <span className="form-hint">{outOnRent} pcs out on rent</span>
          )}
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

      {errors.form && (
        <div className="form-error mt-3" role="alert">
          {errors.form}
        </div>
      )}
    </Modal>
  );
}