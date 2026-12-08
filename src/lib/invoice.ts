// ===========================
// Printable rental bill (self-contained HTML for window.print)
// ===========================

import { formatCurrency, formatDate } from './utils';
import type { RentalOrder } from '../types';

const BUSINESS = {
  name: 'Jay Jalaram Rentals',
  tagline: 'Dish, Bowl & Serving Thali Rental Services',
  address: 'Godown No. 4, Transport Nagar, Meerut, Uttar Pradesh 250002',
  phone: '+91 98765 00000',
  gstin: '09ABCDE1234F1Z5',
};

function esc(value: string): string {
  return value
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

export function buildInvoiceHtml(order: RentalOrder): string {
  const itemRows = order.items
    .map(
      (item) => `
        <tr>
          <td>${esc(item.inventoryCode)}</td>
          <td>${esc(item.inventoryName)}</td>
          <td class="c">${item.rentedQty}</td>
          <td class="r">${formatCurrency(item.rentedQty * (item.missingChargeRate ? item.rentedQty : 0) === 0 ? unitPrice(order, item) : unitPrice(order, item))}</td>
          <td class="c">${order.durationDays}</td>
          <td class="r">${formatCurrency(rentalRowTotal(order, item))}</td>
        </tr>`,
    )
    .join('');

  const missingRows = order.items
    .filter((i) => i.missingQty > 0)
    .map(
      (item) => `
        <tr class="missing">
          <td>${esc(item.inventoryCode)}</td>
          <td>${esc(item.inventoryName)} — missing/damaged</td>
          <td class="c">${item.missingQty}</td>
          <td class="r">${formatCurrency(item.missingChargeRate)}</td>
          <td class="c">—</td>
          <td class="r">${formatCurrency(item.addedMissingCharge)}</td>
        </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Jay Jalaram Rentals — Bill ${esc(order.orderNo)}</title>
<style>
  body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1C1917; margin: 0; background: #FAF8F5; }
  .sheet { max-width: 820px; margin: 24px auto; background: #fff; border: 1px solid #E7E5E4; border-radius: 12px; overflow: hidden; }
  .head { background: linear-gradient(90deg, #C2410C 0%, #D97706 100%); color: #fff; padding: 24px 32px; }
  .head h1 { margin: 0; font-size: 22px; }
  .head p { margin: 4px 0 0; opacity: 0.9; font-size: 13px; }
  .body { padding: 32px; }
  .cols { display: flex; justify-content: space-between; gap: 32px; margin-bottom: 24px; }
  .cols h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #57534E; margin: 0 0 8px; }
  .cols p { margin: 2px 0; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th { text-align: left; background: #F3EFEA; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #57534E; }
  td { padding: 10px 12px; border-bottom: 1px solid #E7E5E4; }
  th.c, td.c { text-align: center; } th.r, td.r { text-align: right; }
  tr.missing td { color: #B91C1C; }
  .totals td { border: none; padding: 6px 12px; }
  .grand td { border-top: 2px solid #E7E5E4; font-weight: 700; font-size: 15px; padding-top: 10px; }
  .due td { color: #C2410C; font-weight: 700; }
  .terms { margin-top: 24px; padding: 16px; background: #F3EFEA; border-left: 4px solid #C2410C; border-radius: 8px; font-size: 12px; color: #57534E; line-height: 1.6; }
  .foot { padding: 16px 32px; border-top: 1px solid #E7E5E4; font-size: 11px; color: #78716C; display: flex; justify-content: space-between; }
  @media print { body { background: #fff; } .sheet { margin: 0; border: none; border-radius: 0; } }
</style>
</head>
<body>
<div class="sheet">
  <div class="head">
    <h1>${BUSINESS.name}</h1>
    <p>${BUSINESS.tagline}</p>
  </div>
  <div class="body">
    <div class="cols">
      <div>
        <h2>Bill To</h2>
        <p><strong>${esc(order.customerName)}</strong></p>
        <p>${esc(order.customerPhone)}</p>
        <p>${esc(order.customerAddress || 'Address on file')}</p>
      </div>
      <div style="text-align:right">
        <h2>Bill Details</h2>
        <p><strong>${esc(order.orderNo)}</strong></p>
        <p>Order date: ${formatDate(order.orderDate)}</p>
        <p>Return date: ${formatDate(order.returnDate)}</p>
        <p>Duration: ${order.durationDays} day(s)</p>
      </div>
    </div>

    <table>
      <thead>
        <tr><th>Code</th><th>Item</th><th class="c">Qty</th><th class="r">Rent ₹/day/pc</th><th class="c">Days</th><th class="r">Amount</th></tr>
      </thead>
      <tbody>
        ${itemRows}
        ${missingRows}
      </tbody>
    </table>

    <table class="totals">
      <tbody>
        <tr><td class="r">Base Rental Total</td><td class="r" style="width:160px">${formatCurrency(order.baseRentalTotal)}</td></tr>
        <tr class="missing"><td class="r">Added Missing / Damage Charges</td><td class="r">+${formatCurrency(order.missingDamageTotal)}</td></tr>
        <tr class="grand"><td class="r">Grand Total</td><td class="r">${formatCurrency(order.grandTotal)}</td></tr>
        <tr><td class="r">Less: Advance Paid</td><td class="r">-${formatCurrency(order.advancePaid)}</td></tr>
        <tr class="due"><td class="r">Balance Due</td><td class="r">${formatCurrency(order.balanceDue)}</td></tr>
      </tbody>
    </table>

    <div class="terms">
      <strong>Terms:</strong> Please settle the outstanding balance before your next booking.
      Rentals are charged per piece per day. Missing or damaged pieces are charged at the per-piece
      replacement rate shown above. Returns are inspected at the godown and the inspected count is final.
    </div>
  </div>
  <div class="foot">
    <span>${BUSINESS.name} · ${BUSINESS.address} · ${BUSINESS.phone} · GSTIN: ${BUSINESS.gstin}</span>
    <span>Thank you for your business!</span>
  </div>
</div>
</body>
</html>`;
}

/** Per-piece daily rent for a row, derived from the persisted order totals. */
function unitPrice(order: RentalOrder, item: RentalOrder['items'][number]): number {
  const base = order.baseRentalTotal;
  if (base <= 0 || order.durationDays <= 0) return 0;
  const qtySum = order.items.reduce((sum, i) => sum + i.rentedQty, 0);
  // exact per-item rate is not persisted; derive from the blended row total
  return Math.round((rentalRowTotal(order, item) / item.rentedQty / order.durationDays) * 100) / 100 || 0;
}

function rentalRowTotal(order: RentalOrder, item: RentalOrder['items'][number]): number {
  if (order.items.length === 0) return 0;
  const qtySum = order.items.reduce((sum, i) => sum + i.rentedQty, 0);
  // Allocation is unknown per-row post-creation; keep totals exact by blending.
  return Math.round((order.baseRentalTotal * item.rentedQty) / (qtySum || 1));
}

/** Opens the bill in a new window and triggers the print dialog. */
export function printInvoice(order: RentalOrder): boolean {
  const printWindow = window.open('', '_blank', 'width=860,height=900');
  if (!printWindow) return false;
  printWindow.document.write(buildInvoiceHtml(order));
  printWindow.document.close();
  printWindow.focus();
  window.setTimeout(() => printWindow.print(), 350);
  return true;
}