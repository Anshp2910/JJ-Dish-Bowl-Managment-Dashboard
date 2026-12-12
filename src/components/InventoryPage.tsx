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
  Utensils,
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
  const [editing, setEditing] = useState<InventorySummary | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventorySummary | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return summaries;
    const q = search.trim().toLowerCase();
    return summaries.filter((i) => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q));
  }, [summaries, search]);

  const lowStockCount = summaries.filter((i) => i.lowStock).length;
  const totalDishes = summaries.reduce((sum, i) => sum + i.totalDishQty, 0);
  const totalBowls = summaries.reduce((sum, i) => sum + i.totalBowlQty, 0);
  const availableDishes = summaries.reduce((sum, i) => sum + i.dishQty, 0);
  const availableBowls = summaries.reduce((sum, i) => sum + i.bowlQty, 0);

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">
            {summaries.length} SKUs · {totalDishes} dishes / {totalBowls} bowls · {lowStockCount} low-stock alert{lowStockCount === 1 ? '' : 's'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={14} />
          Add Item
        </button>
      </div>

      <div className="kpi-grid mb-4">
        <div className="kpi-card">
          <Utensils size={20} className="kpi-icon" />
          <div>
            <div className="kpi-value tabular-nums">{totalDishes}</div>
            <div className="kpi-label">Total Dishes</div>
          </div>
        </div>
        <div className="kpi-card">
          <Package size={20} className="kpi-icon" style={{ color: 'var(--brand-secondary)' }} />
          <div>
            <div className="kpi-value tabular-nums">{totalBowls}</div>
            <div className="kpi-label">Total Bowls</div>
          </div>
        </div>
        <div className="kpi-card">
          <Package size={20} className="kpi-icon" style={{ color: 'var(--brand-primary)' }} />
          <div>
            <div className="kpi-value tabular-nums">{availableDishes}</div>
            <div className="kpi-label">Available Dishes</div>
          </div>
        </div>
        <div className="kpi-card">
          <Package size={20} className="kpi-icon" style={{ color: 'var(--brand-secondary)' }} />
          <div>
            <div className="kpi-value tabular-nums">{availableBowls}</div>
            <div className="kpi-label">Available Bowls</div>
          </div>
        </div>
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
                  <th className="text-right">Dish Qty</th>
                  <th className="text-right">Bowl Qty</th>
                  <th className="text-right">Avail. Dishes</th>
                  <th className="text-right">Avail. Bowls</th>
                  <th>Stock Health</th>
                  <th className="text-right">Combined Rate / Pc (₹)</th>
                  <th className="text-right">Dish Missing Rate (₹)</th>
                  <th className="text-right">Bowl Missing Rate (₹)</th>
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
                    <td className="text-right tabular-nums">{item.totalDishQty}</td>
                    <td className="text-right tabular-nums">{item.totalBowlQty}</td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600 }}>{item.dishQty}</span>
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600 }}>{item.bowlQty}</span>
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
                      <span style={{ fontWeight: 600 }}>{formatCurrency(item.combinedRatePerPc)}</span>
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600, color: 'var(--brand-primary)' }}>
                        {formatCurrency(item.dishMissingRate)}
                      </span>
                    </td>
                    <td className="text-right tabular-nums">
                      <span style={{ fontWeight: 600, color: 'var(--brand-secondary)' }}>
                        {formatCurrency(item.bowlMissingRate)}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => {
                            setEditing(item);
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
            (deleteTarget.dishOutOnRent || 0) + (deleteTarget.bowlOutOnRent || 0) > 0
              ? `${(deleteTarget.dishOutOnRent || 0) + (deleteTarget.bowlOutOnRent || 0)} pcs of ${deleteTarget.code} are currently out on rental orders. Items out on active orders cannot be deleted.`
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
  item?: InventorySummary;
  onClose: () => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState(item?.code || '');
  const [name, setName] = useState(item?.name || '');
  const [dishQty, setDishQty] = useState(item ? String(item.dishQty) : '');
  const [bowlQty, setBowlQty] = useState(item ? String(item.bowlQty) : '');
  const [combinedRatePerPc, setCombinedRatePerPc] = useState(item ? String(item.combinedRatePerPc) : '');
  const [dishMissingRate, setDishMissingRate] = useState(item ? String(item.dishMissingRate) : '');
  const [bowlMissingRate, setBowlMissingRate] = useState(item ? String(item.bowlMissingRate) : '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const outOnRentDish = item ? item.dishOutOnRent : 0;
  const outOnRentBowl = item ? item.bowlOutOnRent : 0;

  const handleSubmit = async () => {
    const next: Record<string, string> = {};
    if (!code.trim()) next.code = 'Item code is required';
    else if (!/^[A-Z]{2,4}-\d{2,4}$/.test(code.trim().toUpperCase())) {
      next.code = 'Use format like DSH-01 or BWL-04';
    }
    if (!name.trim()) next.name = 'Item name is required';
    const dishQtyNum = Number(dishQty);
    const bowlQtyNum = Number(bowlQty);
    if ((!dishQty.trim() && !bowlQty.trim()) || (!Number.isInteger(dishQtyNum) && !Number.isInteger(bowlQtyNum)) || (dishQtyNum < 0) || (bowlQtyNum < 0) || (dishQtyNum + bowlQtyNum < 1)) {
      next.dishQty = 'Enter valid dish/bowl quantities (at least 1 total)';
    } else if (dishQtyNum < outOnRentDish) {
      next.dishQty = `Cannot be below ${outOnRentDish} dishes out on rent`;
    } else if (bowlQtyNum < outOnRentBowl) {
      next.bowlQty = `Cannot be below ${outOnRentBowl} bowls out on rent`;
    }
    const price = Number(combinedRatePerPc);
    if (!combinedRatePerPc.trim() || !Number.isFinite(price) || price < 0) next.combinedRatePerPc = 'Enter a valid combined rate';
    const dishMissing = Number(dishMissingRate);
    if (!dishMissingRate.trim() || !Number.isFinite(dishMissing) || dishMissing < 0) {
      next.dishMissingRate = 'Enter a valid dish missing rate';
    }
    const bowlMissing = Number(bowlMissingRate);
    if (!bowlMissingRate.trim() || !Number.isFinite(bowlMissing) || bowlMissing < 0) {
      next.bowlMissingRate = 'Enter a valid bowl missing rate';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    const payload = {
      code,
      name,
      dishQty: dishQtyNum,
      bowlQty: bowlQtyNum,
      combinedRatePerPc: price,
      dishMissingRate: dishMissing,
      bowlMissingRate: bowlMissing,
    };
    const result = item ? await updateInventory(item.id, payload) : await addInventory(payload);
    setSaving(false);

    if (result.ok) {
      toast.success(item ? `${result.data.name} updated` : `${result.data.name} added to inventory`);
      onClose();
    } else {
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
          <label className="form-label" htmlFor="iDishQty">Dish Quantity</label>
          <input
            id="iDishQty"
            type="number"
            className={`form-input ${errors.dishQty ? 'error' : ''}`}
            value={dishQty}
            onChange={(e) => setDishQty(e.target.value)}
            min={0}
            inputMode="numeric"
          />
          {errors.dishQty ? (
            <span className="form-error">{errors.dishQty}</span>
          ) : (
            item && <span className="form-hint">{outOnRentDish} dishes out on rent</span>
          )}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="iBowlQty">Bowl Quantity</label>
          <input
            id="iBowlQty"
            type="number"
            className={`form-input ${errors.bowlQty ? 'error' : ''}`}
            value={bowlQty}
            onChange={(e) => setBowlQty(e.target.value)}
            min={0}
            inputMode="numeric"
          />
          {errors.bowlQty ? (
            <span className="form-error">{errors.bowlQty}</span>
          ) : (
            item && <span className="form-hint">{outOnRentBowl} bowls out on rent</span>
          )}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="iPrice">Combined Rate / Pc (₹)</label>
          <input
            id="iPrice"
            type="number"
            className={`form-input ${errors.combinedRatePerPc ? 'error' : ''}`}
            value={combinedRatePerPc}
            onChange={(e) => setCombinedRatePerPc(e.target.value)}
            min={0}
            step="0.01"
            inputMode="numeric"
          />
          {errors.combinedRatePerPc && <span className="form-error">{errors.combinedRatePerPc}</span>}
        </div>
      </div>

      <div className="three-col-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="iDishMissing">Dish Missing Rate (₹/pc)</label>
          <input
            id="iDishMissing"
            type="number"
            className={`form-input ${errors.dishMissingRate ? 'error' : ''}`}
            value={dishMissingRate}
            onChange={(e) => setDishMissingRate(e.target.value)}
            min={0}
            step="0.01"
            inputMode="numeric"
          />
          {errors.dishMissingRate && <span className="form-error">{errors.dishMissingRate}</span>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="iBowlMissing">Bowl Missing Rate (₹/pc)</label>
          <input
            id="iBowlMissing"
            type="number"
            className={`form-input ${errors.bowlMissingRate ? 'error' : ''}`}
            value={bowlMissingRate}
            onChange={(e) => setBowlMissingRate(e.target.value)}
            min={0}
            step="0.01"
            inputMode="numeric"
          />
          {errors.bowlMissingRate && <span className="form-error">{errors.bowlMissingRate}</span>}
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