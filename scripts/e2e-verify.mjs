/**
 * End-to-end verification for Jay Jalaram Rentals.
 * Runs against the Vite dev server (:5173) + mock API (:3001).
 *   npx tsx scripts/../scripts/e2e-verify.mjs   (run from project root with playwright installed)
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const APP = 'http://localhost:5173';
const SHOTS = '.verify';
mkdirSync(SHOTS, { recursive: true });

const results = [];
const consoleErrors = [];
let failed = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failed += 1;
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  return ok;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let stage = 'start';
process.on('uncaughtException', async (error) => {
  check(`CRASH at stage "${stage}"`, false, String(error.message).split('\n')[0]);
  await report(`(stopped at: ${stage})`);
  process.exit(1);
});
page.on('console', (msg) => {
  if (msg.type() !== 'error') return;
  const text = msg.text();
  // Expected: blocked webfonts (offline sandbox) + the deliberate 409 delete-guard test
  if (text.includes('ERR_FAILED') || text.includes('409')) return;
  consoleErrors.push(text);
});
page.on('pageerror', (err) => consoleErrors.push(`PAGEERROR: ${err.message}`));
// The sandbox has no external network — block webfonts so screenshots don't hang on font loading.
await page.route(/https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\/.*/, (route) => route.abort());

const text = async (selector) => (await page.locator(selector).first().textContent().catch(() => null));
/** Reliable click: real DOM click via evaluate (bypasses overlay hit-testing).
 *  Scoped to the open modal footer when one is present (avoids header duplicates). */
const clickText = async (t, tag = 'button', scope = '.modal-footer') =>
  page.evaluate(
    ([txt, tg, sc]) => {
      const root = document.querySelector(sc) || document;
      const el = [...root.querySelectorAll(tg)].find((b) => b.textContent.includes(txt) && b.offsetParent !== null);
      if (!el) throw new Error(`click target not found: ${txt} (${tg}) in ${sc}`);
      el.click();
      return true;
    },
    [t, tag, scope],
  );

/** Latest visible toast text (auto-dismisses older ones). */
const latestToast = async () => {
  await page.waitForTimeout(300);
  const toasts = await page.locator('.toast').allTextContents();
  return toasts.length ? toasts[toasts.length - 1] : '';
};

// ================================================================
// 0. Reset the mock API so the run is deterministic
// ================================================================
await page.request.post('http://localhost:3001/api/reset');

// ================================================================
// 1. Dashboard — expectations read from the API itself
// ================================================================
await page.goto(`${APP}/#/dashboard`, { waitUntil: 'networkidle' });
await page.waitForSelector('.kpi-card', { timeout: 15000 });
await page.waitForTimeout(1200);

const expected = await page.evaluate(async () => {
  const d = await (await fetch('http://localhost:3001/api/dashboard')).json();
  const inr = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
  return {
    revenue: inr(d.totalRevenue),
    active: String(d.activeOrdersOut),
    pending: inr(d.pendingBalanceDues),
    ratio: `${d.itemsOut} / ${d.itemsAvailable}`,
  };
});

const kpis = await page.locator('.kpi-card').allTextContents();
check('Dashboard: 4 KPI cards render', kpis.length === 4, `got ${kpis.length}`);
check(`Dashboard: total revenue ₹${expected.revenue}`, kpis[0].includes(expected.revenue), kpis[0].slice(0, 80));
check(`Dashboard: active orders out = ${expected.active}`, kpis[1].includes(expected.active), kpis[1].slice(0, 60));
check(`Dashboard: pending dues ₹${expected.pending}`, kpis[2].includes(expected.pending), kpis[2].slice(0, 60));
check('Dashboard: items out/available ratio', kpis[3].replace(/\s/g, '').includes(expected.ratio.replace(/\s/g, '')), kpis[3].slice(0, 60));

const topRented = await page.locator('.top-rented-item').allTextContents();
check('Dashboard: top rented bars', topRented.length >= 5 && topRented[0].includes('DSH-01'), `${topRented.length} bars`);

const rows = await page.locator('.table tbody tr').count();
check('Dashboard: live active orders table', rows >= 5, `${rows} rows`);
await page.screenshot({ path: `${SHOTS}/01-dashboard.png`, fullPage: false });

// ================================================================
// 2. New order (full lifecycle)
// ================================================================
const stockBefore = await page.evaluate(async () => {
  const r = await fetch('http://localhost:3001/api/inventory');
  const items = await r.json();
  return Object.fromEntries(items.map((i) => [i.code, i.availableQty]));
});

await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.sticky-header button')].find((b) => b.textContent.includes('New Order'));
  btn.click();
});
await page.waitForSelector('.modal', { timeout: 5000 });
await page.waitForTimeout(400);
check('New order: modal opens with auto ORD no', (await text('.modal-title')) === 'New Rental Order');

// search & select customer (React-controlled inputs need the native setter)
await page.evaluate(() => {
  const input = document.querySelector('input[aria-label="Search customers"]');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'Sharma');
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForTimeout(500);
const optionCount = await page.locator('.combo-option').count();
check('New order: customer dropdown filters', optionCount >= 1, `${optionCount} options`);
await page.evaluate(() => {
  const opt = [...document.querySelectorAll('.combo-option')].find((o) => o.textContent.includes('Sharma'));
  opt?.click();
});
await page.waitForTimeout(500);
check('New order: customer selected', (await page.locator('.selected-customer').count()) === 1);

// read the auto-calculated duration, then add DSH-02 (₹12/day) × 50 pcs
const durationText = await page.locator('.duration-display').textContent();
const days = Number(durationText.match(/(\d+)\s*day/)?.[1] ?? 0);
check('New order: duration auto-calculated', days >= 1, durationText.trim());

const dsh02Row = page.locator('.order-item-row', { hasText: 'DSH-02' }).first();
await dsh02Row.locator('button', { hasText: 'Add' }).click();
await page.waitForTimeout(300);
await page.locator('.selected-item-row', { hasText: 'DSH-02' }).locator('input.qty-input').fill('50');
await page.waitForTimeout(300);

const expectedTotal = 50 * 12 * days;
const expectedTotalStr = new Intl.NumberFormat('en-IN').format(expectedTotal);
const calc = await page.locator('.calc-footer').textContent();
check(`New order: live total ₹${expectedTotalStr} (50 × ₹12 × ${days} days)`, calc.includes(expectedTotalStr), calc.slice(0, 90));
await page.screenshot({ path: `${SHOTS}/02-new-order.png` });

// advance paid 1,000 → balance = total − 1,000
const expectedBalance = Math.max(0, expectedTotal - 1000);
const expectedBalanceStr = new Intl.NumberFormat('en-IN').format(expectedBalance);
await page.locator('.calc-footer input[aria-label="Advance paid"]').fill('1000');
await page.waitForTimeout(200);
const calc2 = await page.locator('.calc-footer').textContent();
check(`New order: balance due ₹${expectedBalanceStr} after ₹1,000 advance`, calc2.includes(expectedBalanceStr), calc2.slice(0, 120));

// submit — capture the order no the app reports
await clickText('Create Order');
await page.waitForTimeout(1800);
const toast = await latestToast();
const orderNo = (toast.match(/ORD-\d+/) || [''])[0];
check('New order: success toast with order no', Boolean(orderNo) && toast.includes('created'), toast.slice(0, 90));

// verify order appears + stock deducted
await page.waitForTimeout(1000);
const rowCount = await page.locator(`.table tbody tr:has-text("${orderNo}")`).count();
check('New order: appears in orders list', rowCount >= 1, `${orderNo} in ${rowCount} row(s)`);

const stockAfter = await page.evaluate(async () => {
  const r = await fetch('http://localhost:3001/api/inventory');
  const items = await r.json();
  return Object.fromEntries(items.map((i) => [i.code, i.availableQty]));
});
check('New order: DSH-02 stock deducted by 50', (stockBefore['DSH-02'] ?? 0) - (stockAfter['DSH-02'] ?? 0) === 50,
  `${stockBefore['DSH-02']} -> ${stockAfter['DSH-02']}`);

// ================================================================
// 3. Track / return inspection / settle (ORD-1028, Booked)
// ================================================================
await page.evaluate(() => { window.location.hash = '#/orders'; });
await page.waitForSelector('.table tbody tr', { timeout: 10000 });
await page.waitForTimeout(600);
stage = 'tracking-open';
const trackClicked = await page.evaluate(() => {
  const row = [...document.querySelectorAll('.table tbody tr')].find((r) => r.textContent.includes('ORD-1028'));
  if (!row) return 'row not found';
  const btn = [...row.querySelectorAll('button')].find((b) => b.textContent.includes('Track / Return'));
  if (!btn) return 'button not found';
  btn.click();
  return 'clicked';
});
check('Tracking: Track / Return clicked', trackClicked === 'clicked', trackClicked);
await page.waitForSelector('.modal', { timeout: 8000 });
check('Tracking: modal shows order 1028', (await text('.modal-title')).includes('ORD-1028'));

// timeline
const steps = await page.locator('.timeline-step-label').allTextContents();
check('Tracking: 4-step timeline', steps.length === 4, steps.join(' | '));

// Booked → Out
await clickText('Mark Out for Delivery');
await page.waitForTimeout(1500);
let footerBadge = await page.locator('.modal-footer .badge').first().textContent();
check('Tracking: advanced to Out for Delivery', footerBadge.includes('Out for Delivery'), footerBadge);

// Out → Return Inspection
await clickText('Move to Return Inspection');
await page.waitForTimeout(1500);
footerBadge = await page.locator('.modal-footer .badge').first().textContent();
check('Tracking: advanced to Return Inspection', footerBadge.includes('Return Inspection'), footerBadge);

// audit: DSH-04 rented 10 → return 8 (2 missing @ ₹450 = ₹900)
await page.evaluate(() => {
  const row = [...document.querySelectorAll('.modal .table tbody tr')].find((r) => r.textContent.includes('DSH-04'));
  const input = row.querySelector('input.audit-qty-input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, '8');
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForTimeout(400);
const summary = await page.locator('.payment-summary').textContent();
check('Inspection: added missing charge ₹900 (2 × ₹450)', summary.includes('900'), summary.slice(0, 140));
check('Inspection: missing pcs badge', summary.includes('2 missing pcs'), '');
await page.screenshot({ path: `${SHOTS}/03-return-inspection.png` });

// confirm (two-step)
await clickText('Confirm Return');
await page.waitForTimeout(300);
check('Inspection: two-step ack bar', (await page.locator('.modal-ack-bar').count()) === 1);
await clickText('Confirm — record charges');
await page.waitForTimeout(1500);
const toast2 = await latestToast();
check('Inspection: return confirmed toast', toast2.includes('Return confirmed'), toast2.slice(0, 80));
const summaryAfter = await page.locator('.payment-summary').textContent();
check('Inspection: grand total updated (8,300)', summaryAfter.includes('8,300'), summaryAfter.slice(0, 160));

// settle (two-step)
await clickText('Record Payment & Settle');
await page.waitForTimeout(300);
await clickText('Confirm — mark settled');
await page.waitForTimeout(1500);
const badgeEnd = await page.locator('.modal-footer .badge').first().textContent();
check('Tracking: order settled', badgeEnd.includes('Settled'), badgeEnd);
await page.screenshot({ path: `${SHOTS}/04-settled.png` });

// stock check: DSH-04 gained back 8 (+ other items full)
const stockAfterReturn = await page.evaluate(async () => {
  const r = await fetch('http://localhost:3001/api/inventory');
  const items = await r.json();
  return Object.fromEntries(items.map((i) => [i.code, i.availableQty]));
});
check('Return: DSH-04 restocked by 8 (2 missing stay out)', (stockAfterReturn['DSH-04'] ?? 0) - (stockAfter['DSH-04'] ?? 0) === 8,
  `${stockAfter['DSH-04']} -> ${stockAfterReturn['DSH-04']}`);

// ================================================================
// 4. View bill
// ================================================================
await page.locator('.modal button', { hasText: 'View Bill' }).click();
await page.waitForTimeout(600);
const bill = await page.locator('.bill-preview').textContent().catch(() => '');
check('Bill: preview renders with totals', bill.includes('Base Rental Total') && bill.includes('8,300'), bill.slice(0, 90));
await page.screenshot({ path: `${SHOTS}/05-bill.png` });
await page.evaluate(() => {
  const modals = [...document.querySelectorAll('.modal')];
  const btn = [...(modals[modals.length - 1]?.querySelectorAll('button') || [])].find((b) => b.textContent.includes('Close'));
  btn?.click();
});
await page.waitForTimeout(400);
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

// ================================================================
// 5. Orders page filters + search
// ================================================================
const chips = await page.locator('.chip').allTextContents();
check('Orders: status filter chips with counts', chips.length === 6, chips.join(' | '));
await page.locator('.chip', { hasText: 'Settled' }).click();
await page.waitForTimeout(400);
const settledRows = await page.locator('.table tbody tr').count();
check('Orders: Settled filter narrows list', settledRows > 0 && settledRows < 28, `${settledRows} settled rows`);
await page.locator('.chip', { hasText: 'All' }).click();
await page.waitForTimeout(300);
await page.locator('input[aria-label="Search orders"]').fill('Mehta');
await page.waitForTimeout(400);
const searchRows = await page.locator('.table tbody tr').count();
check('Orders: search by customer name', searchRows >= 1, `${searchRows} rows for "Mehta"`);
await page.screenshot({ path: `${SHOTS}/06-orders.png` });

// ================================================================
// 6. Customers: drawer + add
// ================================================================
await page.evaluate(() => { window.location.hash = '#/customers'; });
await page.waitForTimeout(900);
await page.locator('.table tbody tr', { hasText: 'Gupta Wedding Event' }).click();
await page.waitForSelector('.drawer', { timeout: 5000 });
const drawer = await page.locator('.drawer').textContent();
check('Customers: history drawer opens', drawer.includes('Rental Order History'), drawer.slice(0, 60));
check('Customers: drawer shows missing history section', drawer.includes('Missing / Damaged Item History'));
await page.screenshot({ path: `${SHOTS}/07-customer-drawer.png` });
await page.keyboard.press('Escape');
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.drawer button')].find((b) => b.textContent.includes('Close'));
  btn?.click();
});
await page.waitForSelector('.drawer', { state: 'detached', timeout: 5000 });

await clickText('Add Customer', 'button', 'body');
await page.waitForSelector('.modal', { timeout: 5000 });
await page.locator('#cName').fill('Rathore Tent House');
await page.locator('#cPhone').fill('9812345678');
await page.locator('#cAddress').fill('Tent Nagar, Jaipur, Rajasthan 302001');
await page.screenshot({ path: `${SHOTS}/08-add-customer.png` });
await clickText('Add Customer', 'button');
await page.waitForTimeout(1200);
const toastCust = await latestToast();
check('Customers: add customer toast', toastCust.includes('Rathore'), toastCust.slice(0, 80));
await page.locator('input[aria-label="Search customers"]').fill('Rathore');
await page.waitForTimeout(500);
const custRow = await page.locator('.table tbody tr', { hasText: 'Rathore' }).count();
check('Customers: new customer appears in table', custRow === 1);

// ================================================================
// 7. Inventory: add / edit / delete guard
// ================================================================
await page.evaluate(() => { window.location.hash = '#/inventory'; });
await page.waitForTimeout(900);
await clickText('Add Item', 'button', 'body');
await page.waitForSelector('.modal', { timeout: 5000 });
await page.locator('#iCode').fill('DSH-99');
await page.locator('#iName').fill('Steel Lota with Lid');
await page.locator('#iTotal').fill('120');
await page.locator('#iPrice').fill('18');
await page.locator('#iMissing').fill('140');
await clickText('Add Item', 'button');
await page.waitForTimeout(1200);
const toastInv = await latestToast();
check('Inventory: add item toast', toastInv.includes('Steel Lota'), toastInv.slice(0, 80));
const newRow = await page.locator('.table tbody tr', { hasText: 'DSH-99' }).textContent();
check('Inventory: new item in table', newRow.includes('120'), newRow.slice(0, 80));

// delete guard: DSH-01 is out on orders → expect error toast
await page.locator('.table tbody tr', { hasText: 'DSH-01' }).locator('button[aria-label^="Delete"]').click();
await page.waitForTimeout(400);
const confirmTitle = await text('.modal-title');
check('Inventory: delete confirm dialog', confirmTitle.includes('DSH-01') || confirmTitle.includes('Thali'), confirmTitle);
await clickText('Delete item', 'button');
await page.waitForTimeout(1200);
const guardToast = await latestToast();
check('Inventory: active-order delete blocked (409)', guardToast.includes('Cannot delete'), guardToast.slice(0, 100));

// delete the new item (not out) → success
await page.locator('.table tbody tr', { hasText: 'DSH-99' }).locator('button[aria-label^="Delete"]').click();
await page.waitForTimeout(400);
await clickText('Delete item', 'button');
await page.waitForTimeout(1200);
const delToast = await latestToast();
check('Inventory: delete unused item succeeds', delToast.includes('deleted'), delToast.slice(0, 80));
await page.screenshot({ path: `${SHOTS}/09-inventory.png` });

// ================================================================
// 8. Responsive — no horizontal overflow
// ================================================================
for (const [label, width] of [['mobile', 375], ['tablet', 768], ['desktop', 1280]]) {
  await page.setViewportSize({ width, height: 900 });
  await page.waitForTimeout(500);
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(`Responsive [${label} ${width}px]: no horizontal overflow`, overflow.doc <= overflow.win + 1,
    `scrollWidth=${overflow.doc} innerWidth=${overflow.win}`);
}
await page.setViewportSize({ width: 375, height: 900 });
await page.waitForTimeout(400);
const mobileBtn = await page.evaluate(() => {
  const btn = document.querySelector('.mobile-menu-btn');
  if (!btn) return 'missing';
  const cs = getComputedStyle(btn);
  // inline-flex blockifies to flex as a flex-item — anything but 'none' is visible
  return cs.display === 'none' ? 'hidden' : `visible (${cs.display})`;
});
check('Responsive [mobile]: hamburger menu visible', mobileBtn.startsWith('visible'), mobileBtn);
await page.screenshot({ path: `${SHOTS}/10-mobile.png`, fullPage: false });

// ================================================================
// Report (always prints, even on failure)
// ================================================================
async function report(label) {
  try {
    await browser.close();
  } catch {}
  console.log(`\n================ E2E RESULTS ${label} ================`);
  console.log(results.join('\n'));
  console.log('=============================================');
  console.log(`Console/page errors: ${consoleErrors.length}`);
  for (const e of consoleErrors.slice(0, 10)) console.log('  ERR:', e.slice(0, 200));
  console.log(`\n${results.length - failed}/${results.length} checks passed, ${failed} failed`);
}

await report('COMPLETE');
process.exit(failed > 0 || consoleErrors.length > 0 ? 1 : 0);