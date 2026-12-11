/**
 * End-to-end verification for Jay Jalaram Rentals (empty-database flow).
 *
 * Requires the Vite dev server (:5173) and the Express API (:3001) to be
 * running, both pointed at the same DATABASE_URL:
 *
 *   npm run dev
 *   npm run api
 *   npm run verify:e2e
 *
 * The suite starts by clearing all tables, proves every empty state, then
 * creates inventory + customer + order through the UI and drives the full
 * order lifecycle (dispatch -> return -> settle). It clears the tables again
 * when it finishes, so the database is left empty.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const APP = 'http://localhost:5173';
const API = 'http://localhost:3001';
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

const api = async (path, options = {}) => {
  const res = await fetch(`${API}/api${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  const body = await res.text();
  let json = null;
  try {
    json = body ? JSON.parse(body) : null;
  } catch {
    json = body;
  }
  return { status: res.status, body: json };
};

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
  if (text.includes('ERR_FAILED') || text.includes('favicon')) return;
  consoleErrors.push(text);
});
page.on('pageerror', (err) => consoleErrors.push(`PAGEERROR: ${err.message}`));

const suppressFonts = async () => {
  await page.route(/https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\/.*/, (route) => route.abort());
};

const textOf = async (selector) => page.locator(selector).first().textContent().catch(() => null);

/** Real DOM click via evaluate: bypasses overlay hit-testing and header duplicates. */
const clickIn = async (scope, selector, contains) =>
  page.evaluate(
    ([sc, sel, txt]) => {
      const root = document.querySelector(sc) || document;
      const els = [...root.querySelectorAll(sel)].filter((el) => el.offsetParent !== null);
      const el = txt ? els.find((b) => (b.textContent || '').includes(txt)) : els[0];
      if (!el) throw new Error(`click target not found: ${txt || sel} (${sel}) in ${sc}`);
      el.click();
    },
    [scope, selector, contains ?? null],
  );

const clickButton = (label, scope = 'body') => clickIn(scope, 'button', label);

const setInput = async (selector, value) =>
  page.evaluate(
    ([sel, val]) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`input not found: ${sel}`);
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    [selector, value],
  );

const goto = async (route) => {
  await page.goto(`${APP}/#/${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
};

const refreshData = async () => {
  await clickIn('body', 'button', 'Refresh Data');
  await page.waitForSelector('.modal', { timeout: 5000 });
  await page.waitForTimeout(300);
  await clickIn('.modal', '.modal-footer button', 'Refresh');
  await page.waitForTimeout(1500);
};

// ================================================================
// 0. Clear the database, start the app
// ================================================================
stage = 'reset';
const resetStart = await api('/reset', { method: 'POST' });
check('API: reset clears all tables', resetStart.status === 200, `status=${resetStart.status}`);

await suppressFonts();
await goto('dashboard');
await page.waitForSelector('.kpi-card', { timeout: 15000 });

// ================================================================
// 1. Empty states
// ================================================================
stage = 'empty states';
const kpis = await page.locator('.kpi-card').allTextContents();
check('Dashboard: 4 KPI cards render', kpis.length === 4, `got ${kpis.length}`);
check('Dashboard: revenue is ₹0', kpis[0].includes('0'), kpis[0].slice(0, 80));
check('Dashboard: active orders is 0', kpis[1].includes('0'), kpis[1].slice(0, 60));
check('Dashboard: pending dues is ₹0', kpis[2].includes('0'), kpis[2].slice(0, 60));

const emptyDash = await page.locator('body').innerText();
check('Dashboard: empty trend message', /No revenue recorded yet|Nothing rented yet/i.test(emptyDash));
check('Dashboard: no active orders message', /No active/i.test(emptyDash));

await goto('customers');
check('Customers: empty heading', (await page.locator('body').innerText()).includes('0 registered customers'));
check('Customers: empty state copy', (await page.locator('body').innerText()).includes('Add your first customer to get started'));

await goto('inventory');
check('Inventory: empty heading', (await page.locator('body').innerText()).includes('0 dish & bowl SKUs'));
check('Inventory: empty state copy', (await page.locator('body').innerText()).includes('Add your first dish or bowl'));

await goto('orders');
check('Orders: empty heading', (await page.locator('body').innerText()).includes('0 total orders'));
check('Orders: empty state copy', (await page.locator('body').innerText()).includes('No orders yet'));

// ================================================================
// 2. Create fixtures through the API, then prove the UI renders them
// ================================================================
stage = 'fixtures';
const inv = await api('/inventory', {
  method: 'POST',
  body: JSON.stringify({ code: 'DSH-01', name: 'Steel Plate 12in', totalQty: 10, rentedPrice: 15, missingCharge: 120 }),
});
check('API: create inventory', inv.status === 200 && inv.body?.id, `status=${inv.status}`);

const cust = await api('/customers', {
  method: 'POST',
  body: JSON.stringify({ name: 'Ramesh Patel', phone: '9876543210', address: '12 MG Road, Ahmedabad' }),
});
check('API: create customer', cust.status === 200 && cust.body?.id, `status=${cust.status}`);

await goto('inventory');
await refreshData();
check('Inventory: new item listed', (await page.locator('body').innerText()).includes('DSH-01'));
check('Inventory: stock shows 10 available', /10/.test(await textOf('.table tbody tr')));

await goto('customers');
await refreshData();
check('Customers: new customer listed', (await page.locator('body').innerText()).includes('Ramesh Patel'));

// ================================================================
// 3. Create an order through the UI (empty-DB auto order number)
// ================================================================
stage = 'ui order';
await goto('orders');
await clickIn('header', 'button', 'New Order');
await page.waitForSelector('.modal', { timeout: 5000 });
await page.waitForTimeout(400);

const autoOrderNo = await page.inputValue('#orderNo');
check('New order: auto order no is valid', /^ORD-\d{3,}$/.test(autoOrderNo), autoOrderNo);

await setInput('input[aria-label="Search customers"]', 'Ramesh');
await page.waitForTimeout(500);
const optionCount = await page.locator('.combo-option').count();
check('New order: customer search filters', optionCount >= 1, `${optionCount} options`);
await clickIn('.modal', '.combo-option', 'Ramesh');
await page.waitForTimeout(300);
check('New order: customer selected', (await page.locator('.selected-customer').count()) === 1);

const addressPrefilled = await page.inputValue('#deliveryAddress');
check('New order: address prefilled from customer', addressPrefilled.includes('MG Road'), addressPrefilled);

await clickIn('.modal', 'button[aria-label="Add Steel Plate 12in"]');
await page.waitForTimeout(400);
check('New order: item added to draft', (await page.locator('body').innerText()).includes('1 pcs · 1 item type'));

const durationText = (await textOf('.duration-display')) ?? '';
check('New order: duration auto-calculated', /[1-9]\d*\s*day/.test(durationText), durationText.trim());

await clickIn('.modal', '.modal-footer button.btn-primary');
await page.waitForFunction(() => !document.querySelector('.modal'), { timeout: 30000 });
await page.waitForTimeout(1500);

const ordersAfterCreate = await api('/orders');
const inventoryAfterOrder = await api('/inventory');
check('API: order persisted', ordersAfterCreate.body?.length === 1, `${ordersAfterCreate.body?.length ?? '?'} orders`);
check('API: stock decremented', inventoryAfterOrder.body?.[0]?.availableQty === 9, String(inventoryAfterOrder.body?.[0]?.availableQty));
check('Orders: new order listed', (await page.locator('body').innerText()).includes(autoOrderNo));

// ================================================================
// 4. Full lifecycle through the tracking modal
// ================================================================
stage = 'dispatch';
await clickIn('.table', 'button', 'Track / Return');
await page.waitForSelector('.modal', { timeout: 5000 });
await page.waitForTimeout(500);
check('Tracking: modal shows order no', (await textOf('.modal-title'))?.includes(autoOrderNo));

await clickButton('Mark Out for Delivery', '.modal-footer');
await page.waitForTimeout(2500);
const dispatched = await api('/orders');
check('Dispatch: status moved out', dispatched.body?.[0]?.status === 'OUT_FOR_DELIVERY', dispatched.body?.[0]?.status);
check('Dispatch: badge shows out for delivery', (await textOf('.modal-footer .badge'))?.includes('Out for Delivery'));

stage = 'inspection';
await page.waitForFunction(
  () => [...document.querySelectorAll('.modal-footer button')].some((b) => b.textContent.includes('Move to Return Inspection')),
  { timeout: 20000 },
);
await clickButton('Move to Return Inspection', '.modal-footer');
await page.waitForTimeout(2500);
const inspecting = await api('/orders');
check('Inspection: status moved', inspecting.body?.[0]?.status === 'RETURN_INSPECTION', inspecting.body?.[0]?.status);

stage = 'return';
await page.waitForFunction(
  () => [...document.querySelectorAll('.modal-footer button')].some((b) => b.textContent.includes('Confirm Return')),
  { timeout: 20000 },
);
const returnedQty = await page.inputValue('.audit-qty-input');
check('Return: good qty defaults to full rented qty', returnedQty === '1', returnedQty);

await clickButton('Confirm Return', '.modal-footer');
await page.waitForTimeout(500);
check('Return: confirmation bar shown', (await page.locator('body').innerText()).includes('Click the button again to proceed'));
await clickButton('Confirm — record charges', '.modal-footer');
await page.waitForTimeout(3000);
const returned = await api('/orders');
const inventoryAfterReturn = await api('/inventory');
check('Return: status returned unpaid', returned.body?.[0]?.status === 'RETURNED_UNPAID', returned.body?.[0]?.status);
check('Return: stock restocked', inventoryAfterReturn.body?.[0]?.availableQty === 10, String(inventoryAfterReturn.body?.[0]?.availableQty));

stage = 'settle';
await page.waitForFunction(
  () => [...document.querySelectorAll('.modal-footer button')].some((b) => b.textContent.includes('Record Payment & Settle')),
  { timeout: 20000 },
);
await clickButton('Record Payment & Settle', '.modal-footer');
await page.waitForTimeout(500);
await clickButton('Confirm — mark settled', '.modal-footer');
await page.waitForTimeout(3000);

const settled = await api('/orders');
check('Settle: order status settled', settled.body?.[0]?.status === 'SETTLED', settled.body?.[0]?.status);
check('Settle: balance due is 0', Number(settled.body?.[0]?.balanceDue) === 0, String(settled.body?.[0]?.balanceDue));
check('Settle: dashboard revenue booked', (await api('/dashboard')).body?.totalRevenue === 45, String((await api('/dashboard')).body?.totalRevenue));

await clickIn('.modal-footer', 'button', 'Close');
await page.waitForTimeout(500);

// ================================================================
// 5. Delete guards (referenced rows must return a clean 409)
// ================================================================
stage = 'delete guards';
const delInv = await api(`/inventory/${inv.body.id}`, { method: 'DELETE' });
check('Delete: referenced inventory blocked with 409', delInv.status === 409, `status=${delInv.status}`);
const delCust = await api(`/customers/${cust.body.id}`, { method: 'DELETE' });
check('Delete: referenced customer blocked with 409', delCust.status === 409, `status=${delCust.status}`);

// ================================================================
// 6. Console hygiene + reset back to empty
// ================================================================
stage = 'console';
await page.waitForTimeout(800);
check('No unexpected console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

stage = 'final reset';
const resetEnd = await api('/reset', { method: 'POST' });
check('API: final reset clears all tables', resetEnd.status === 200, `status=${resetEnd.status}`);
const finalCounts = await Promise.all(['/inventory', '/customers', '/orders', '/loss-log'].map((p) => api(p)));
check(
  'API: database left empty',
  finalCounts.every((r) => Array.isArray(r.body) && r.body.length === 0),
  finalCounts.map((r, i) => `${['inventory', 'customers', 'orders', 'loss-log'][i]}=${r.body?.length}`).join(' '),
);

await page.screenshot({ path: `${SHOTS}/e2e-final.png`, fullPage: false });

await report();

async function report(footer = '') {
  console.log('');
  for (const line of results) console.log(line);
  console.log('');
  console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILURE(S)`);
  if (footer) console.log(footer);
  await browser.close().catch(() => {});
  process.exit(failed === 0 ? 0 : 1);
}
