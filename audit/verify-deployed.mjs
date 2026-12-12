import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://jayjalaram.dpdns.org';
const BYPASS = 'gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const OUT = path.resolve('audit');

const log = { consoleErrors: [], pageErrors: [], httpErrors: [], requestFailures: [], checks: [], notes: [] };
let currentPhase = 'startup';
const phase = (name) => { currentPhase = name; log.notes.push(`phase: ${name}`); };

function addCheck(name, pass, detail) {
  log.checks.push({ name, pass, detail });
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  ignoreHTTPSErrors: true,
  extraHTTPHeaders: { 'x-vercel-protection-bypass': BYPASS },
});
const page = await context.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') {
    log.consoleErrors.push({ phase: currentPhase, url: page.url(), text: msg.text(), location: msg.location() });
  }
});
page.on('pageerror', (err) => {
  log.pageErrors.push({ phase: currentPhase, url: page.url(), text: String(err && err.stack || err) });
});
page.on('response', (res) => {
  if (res.status() >= 400) {
    log.httpErrors.push({
      phase: currentPhase,
      status: res.status(),
      method: res.request().method(),
      resourceType: res.request().resourceType(),
      url: res.url(),
    });
  }
});
page.on('requestfailed', (req) => {
  log.requestFailures.push({ phase: currentPhase, url: req.url(), method: req.method(), failure: req.failure()?.errorText || 'unknown' });
});

async function shot(name, fullPage = true) {
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage });
  return p;
}

async function waitForAny(selectors, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    for (const sel of selectors) {
      if (await page.locator(sel).first().isVisible().catch(() => false)) return sel;
    }
    await page.waitForTimeout(250);
  }
  throw new Error(`Timed out waiting for any of: ${selectors.join(', ')}`);
}

let loginUrl = null, afterLoginUrl = null, inventoryUrl = null;

try {
  // ---------- 1. Login ----------
  phase('login-page');
  await page.goto(`${BASE}/login?x-vercel-protection-bypass=${BYPASS}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForSelector('#email', { timeout: 30000 });
  loginUrl = page.url();
  const loginTitle = await page.title();
  const loginBody = (await page.locator('body').innerText()).slice(0, 400);
  await shot('login-1280.png');
  addCheck('Login page loads', /admin@jayjalaram/i.test(loginBody), `title=${JSON.stringify(loginTitle)} url=${loginUrl}`);

  phase('login-submit');
  await page.fill('#email', 'admin@jayjalaram.example.in');
  await page.fill('#password', 'admin123');
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 45000 }).catch(() => {}),
    page.locator('form.auth-form button[type="submit"]').click(),
  ]);
  await waitForAny(['.app-layout', 'nav[aria-label="Main navigation"]'], 45000);
  await page.waitForTimeout(1500);
  afterLoginUrl = page.url();
  const appVisible = await page.locator('nav[aria-label="Main navigation"]').isVisible();
  addCheck('Login succeeds into authenticated app', appVisible && !afterLoginUrl.includes('/login'), `finalUrl=${afterLoginUrl}`);
  await shot('dashboard-after-login-1280.png');

  // ---------- 2/3. Inventory ----------
  phase('inventory');
  await page.locator('nav[aria-label="Main navigation"] button', { hasText: 'Inventory' }).click();
  await page.waitForFunction(() => document.querySelector('.page-title')?.textContent?.trim() === 'Inventory', { timeout: 30000 });
  await page.waitForSelector('table tbody tr', { timeout: 30000 }).catch(() => {});
  // allow data fetch to settle
  await page.waitForTimeout(2500);
  inventoryUrl = page.url();

  const inventory = await page.evaluate(() => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return {
      url: location.href,
      heading: clean(document.querySelector('.page-title')?.textContent),
      subtitle: clean(document.querySelector('.page-subtitle')?.textContent),
      kpis: [...document.querySelectorAll('.kpi-card')].map((c) => ({
        value: clean(c.querySelector('.kpi-value')?.textContent),
        label: clean(c.querySelector('.kpi-label')?.textContent),
      })),
      headers: [...document.querySelectorAll('table thead th')].map((th) => clean(th.textContent)),
      rows: [...document.querySelectorAll('table tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].map((td) => clean(td.textContent))
      ),
      bodyHasTotalItemCodes: document.body.innerText.includes('Total Item Codes'),
      emptyState: document.querySelector('.empty-state-title')?.textContent || null,
    };
  });

  const headerNorm = inventory.headers.map((h) => h.replace(/\s*\(₹\)/g, '').replace(/\s*\/\s*Pc/gi, '/Pc').trim().toLowerCase());
  const requiredHeaders = ['item code', 'dish qty', 'bowl qty', 'combined rate/pc', 'dish missing rate', 'bowl missing rate', 'actions'];
  const missingHeaders = requiredHeaders.filter((req) => !headerNorm.some((h) => h.includes(req)));
  addCheck('Inventory table headers present', missingHeaders.length === 0, `headers=${JSON.stringify(inventory.headers)} missing=${JSON.stringify(missingHeaders)}`);

  const rowFor = (code) => inventory.rows.find((r) => r[0] === code);
  const set01 = rowFor('SET-01');
  const set02 = rowFor('SET-02');
  addCheck('SET-01 Golden Set row renders', Boolean(set01 && set01.join(' ').includes('Golden Set')), set01 ? JSON.stringify(set01) : 'row not found');
  addCheck('SET-02 Black Set row renders', Boolean(set02 && set02.join(' ').includes('Black Set')), set02 ? JSON.stringify(set02) : 'row not found');

  const kpiMap = Object.fromEntries(inventory.kpis.map((k) => [k.label, k.value]));
  const kpiSubtitleMatch = /(\d+)\s*SKUs?\s*·\s*(\d+)\s*dishes\s*\/\s*(\d+)\s*bowls/i.exec(inventory.subtitle || '');
  const totalItemCodesCheck = inventory.bodyHasTotalItemCodes && kpiMap['Total Item Codes'] === '2';
  addCheck(
    'KPI Total Item Codes = 2',
    totalItemCodesCheck,
    `kpiCards=${JSON.stringify(inventory.kpis)} subtitle=${JSON.stringify(inventory.subtitle)}`
  );
  addCheck(
    'KPI Total Dishes = 2400',
    kpiMap['Total Dishes'] === '2400' || (kpiSubtitleMatch && kpiSubtitleMatch[2] === '2400'),
    `Total Dishes card=${JSON.stringify(kpiMap['Total Dishes'])} subtitleMatch=${JSON.stringify(kpiSubtitleMatch && kpiSubtitleMatch.slice(0, 4))}`
  );
  addCheck(
    'KPI Total Bowls = 4800',
    kpiMap['Total Bowls'] === '4800' || (kpiSubtitleMatch && kpiSubtitleMatch[3] === '4800'),
    `Total Bowls card=${JSON.stringify(kpiMap['Total Bowls'])} subtitleMatch=${JSON.stringify(kpiSubtitleMatch && kpiSubtitleMatch.slice(0, 4))}`
  );

  const desktopShot = await shot('inventory-desktop-1280.png');

  // ---------- 5. Add item dialog ----------
  phase('add-item-dialog');
  await page.locator('.page-header button', { hasText: 'Add Item' }).click();
  const addDialog = page.locator('[role="dialog"]');
  await addDialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(400);
  const addInfo = await addDialog.evaluate((d) => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return {
      title: clean(d.querySelector('.modal-title')?.textContent),
      labels: [...d.querySelectorAll('label')].map((l) => clean(l.textContent)),
      inputs: [...d.querySelectorAll('input')].map((i) => ({ id: i.id, type: i.type, value: i.value, placeholder: i.placeholder })),
      buttons: [...d.querySelectorAll('button')].map((b) => clean(b.textContent) || b.getAttribute('aria-label')),
    };
  });
  const addFields = ['Item Code', 'Item Name', 'Dish Quantity', 'Bowl Quantity', 'Combined Rate', 'Dish Missing Rate', 'Bowl Missing Rate'];
  const missingAddFields = addFields.filter((f) => !addInfo.labels.some((l) => l.toLowerCase().includes(f.toLowerCase())));
  addCheck('Add item dialog opens with expected fields', addInfo.title === 'Add Inventory Item' && missingAddFields.length === 0, `title=${JSON.stringify(addInfo.title)} labels=${JSON.stringify(addInfo.labels)} missing=${JSON.stringify(missingAddFields)}`);
  const addShot = await shot('inventory-add-item-dialog-1280.png');

  // trigger required-field validation only (no persistence)
  const invApiWritesBefore = log.httpErrors.length; // not meaningful for writes; use request tracking below
  let postRequests = [];
  const onRequest = (req) => {
    if (req.method() !== 'GET' && req.url().includes('/api/inventory')) postRequests.push(`${req.method()} ${req.url()}`);
  };
  page.on('request', onRequest);
  await addDialog.locator('.modal-footer button', { hasText: 'Add Item' }).click();
  await page.waitForTimeout(600);
  const validationErrors = await addDialog.locator('.form-error').allInnerTexts();
  addCheck('Add item required-field validation triggers', validationErrors.length >= 2, `errors=${JSON.stringify(validationErrors)} writes=${JSON.stringify(postRequests)} dialogStillOpen=${await addDialog.isVisible()}`);
  addCheck('Add item validation made no write request', postRequests.length === 0, JSON.stringify(postRequests));
  const validationShot = await shot('inventory-add-item-validation-1280.png');
  page.off('request', onRequest);

  await addDialog.locator('.modal-footer button', { hasText: 'Cancel' }).click();
  await addDialog.waitFor({ state: 'hidden', timeout: 10000 });
  addCheck('Add item dialog cancels without saving', !(await addDialog.isVisible()), `rowsStill=${await page.locator('table tbody tr').count()}`);

  // ---------- 6. Edit dialog SET-01 ----------
  phase('edit-dialog');
  await page.locator('button[aria-label="Edit Golden Set"]').click();
  const editDialog = page.locator('[role="dialog"]');
  await editDialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(300);
  const editInfo = await editDialog.evaluate((d) => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const values = {};
    d.querySelectorAll('input').forEach((i) => { values[i.id || i.name || i.type] = i.value; });
    return { title: clean(d.querySelector('.modal-title')?.textContent), values };
  });
  addCheck(
    'Edit SET-01 dialog opens prefilled',
    editInfo.title === 'Edit Inventory Item' && editInfo.values.iCode === 'SET-01' && editInfo.values.iName === 'Golden Set' && editInfo.values.iDishQty === '1200' && editInfo.values.iBowlQty === '2400',
    JSON.stringify(editInfo)
  );
  const editShot = await shot('inventory-edit-set01-dialog-1280.png');
  await editDialog.locator('.modal-footer button', { hasText: 'Cancel' }).click();
  await editDialog.waitFor({ state: 'hidden', timeout: 10000 });
  addCheck('Edit dialog cancels without saving', !(await editDialog.isVisible()), 'dialog closed');

  // ---------- 7. Delete confirmation SET-01 ----------
  phase('delete-dialog');
  await page.locator('button[aria-label="Delete Golden Set"]').click();
  const delDialog = page.locator('[role="dialog"]');
  await delDialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(300);
  const delInfo = await delDialog.evaluate((d) => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return {
      title: clean(d.querySelector('.modal-title')?.textContent),
      body: clean(d.querySelector('.confirm-body')?.textContent),
      buttons: [...d.querySelectorAll('button')].map((b) => clean(b.textContent) || b.getAttribute('aria-label')),
    };
  });
  addCheck('Delete SET-01 confirmation appears', /Delete Golden Set\?/.test(delInfo.title) && delInfo.body.includes('SET-01'), JSON.stringify(delInfo));
  const deleteShot = await shot('inventory-delete-set01-confirm-1280.png');
  await delDialog.locator('.modal-footer button', { hasText: 'Cancel' }).click();
  await delDialog.waitFor({ state: 'hidden', timeout: 10000 });
  await page.waitForTimeout(500);
  const rowCountAfterCancel = await page.locator('table tbody tr').count();
  const set01Still = await page.locator('table tbody tr', { hasText: 'SET-01' }).count();
  addCheck('Delete canceled — SET-01 preserved', !(await delDialog.isVisible()) && rowCountAfterCancel === 2 && set01Still === 1, `rows=${rowCountAfterCancel} set01Rows=${set01Still}`);

  // ---------- 4b. Mobile ----------
  phase('mobile-inventory');
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${BASE}/#/inventory`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForSelector('table tbody tr', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const mobile = await page.evaluate(() => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const vw = window.innerWidth;
    const de = document.documentElement;
    const tc = document.querySelector('.table-container');
    const tw = document.querySelector('.table-wrapper');
    const overflowEls = [];
    document.querySelectorAll('.workspace-content *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > vw + 1) {
        overflowEls.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 80), right: Math.round(r.right), width: Math.round(r.width) });
      }
    });
    const stylesOf = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { overflowX: cs.overflowX, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, fontSize: cs.fontSize };
    };
    return {
      url: location.href,
      viewportWidth: vw,
      docScrollWidth: de.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      pageOverflows: de.scrollWidth > vw + 1,
      tableContainer: stylesOf(tc),
      tableWrapper: stylesOf(tw),
      overflowCount: overflowEls.length,
      overflowSample: overflowEls.slice(0, 12),
      titleFontSize: stylesOf(document.querySelector('.page-title'))?.fontSize,
      cellFontSize: stylesOf(document.querySelector('table tbody td'))?.fontSize,
      bodyFontSize: getComputedStyle(document.body).fontSize,
      kpiCols: getComputedStyle(document.querySelector('.kpi-grid')).gridTemplateColumns,
      headers: [...document.querySelectorAll('table thead th')].map((th) => clean(th.textContent)),
    };
  });
  addCheck('Mobile page has no page-level horizontal overflow', !mobile.pageOverflows, JSON.stringify({ docScrollWidth: mobile.docScrollWidth, vw: mobile.viewportWidth, tableContainer: mobile.tableContainer, tableWrapper: mobile.tableWrapper }));
  const mobileShot = await shot('inventory-mobile-360.png');

  // ---------- 9. Dashboard / Orders ----------
  phase('dashboard');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForFunction(() => document.querySelector('.page-title')?.textContent?.trim() === 'Dashboard', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const dash = await page.evaluate(() => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return {
      url: location.href,
      heading: clean(document.querySelector('.page-title')?.textContent),
      bodySnippet: clean(document.body.innerText).slice(0, 900),
      emptyStates: [...document.querySelectorAll('.empty-state-title, .empty-state-text')].map((e) => clean(e.textContent)),
      kpis: [...document.querySelectorAll('.kpi-card')].map((c) => clean(c.textContent)).slice(0, 8),
    };
  });
  addCheck('Dashboard renders', dash.heading === 'Dashboard' && dash.bodySnippet.length > 20, JSON.stringify({ heading: dash.heading, emptyStates: dash.emptyStates }));
  const dashShot = await shot('dashboard-1280.png');

  phase('orders');
  await page.goto(`${BASE}/#/orders`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForFunction(() => document.querySelector('.page-title')?.textContent?.trim() === 'Orders', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const orders = await page.evaluate(() => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return {
      url: location.href,
      heading: clean(document.querySelector('.page-title')?.textContent),
      bodySnippet: clean(document.body.innerText).slice(0, 900),
      emptyStates: [...document.querySelectorAll('.empty-state-title, .empty-state-text')].map((e) => clean(e.textContent)),
      tableRows: document.querySelectorAll('table tbody tr').length,
    };
  });
  addCheck('Orders renders with empty state', orders.heading === 'Orders' && (orders.emptyStates.some((t) => /No orders yet/i.test(t)) || orders.tableRows === 0), JSON.stringify({ heading: orders.heading, emptyStates: orders.emptyStates, tableRows: orders.tableRows }));
  const ordersShot = await shot('orders-1280.png');

  log.evidence = {
    loginUrl, afterLoginUrl, inventoryUrl,
    inventory, inventoryChecks: { missingHeaders, set01, set02, kpiMap },
    addInfo, addShot, validationErrors, validationShot,
    editInfo, editShot, delInfo, deleteShot,
    mobile, mobileShot,
    dash, dashShot, orders, ordersShot,
    desktopShot,
  };
} catch (err) {
  addCheck('Session completed without fatal error', false, String(err && err.stack || err));
  try { await shot('fatal-error.png'); } catch {}
} finally {
  log.runAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'verify-report.json'), JSON.stringify(log, null, 2));
  await browser.close();
}

// compact stdout
console.log(JSON.stringify({
  checks: log.checks,
  consoleErrors: log.consoleErrors,
  pageErrors: log.pageErrors,
  httpErrors: log.httpErrors,
  requestFailures: log.requestFailures,
  evidence: log.evidence ? {
    loginUrl: log.evidence.loginUrl,
    afterLoginUrl: log.evidence.afterLoginUrl,
    inventoryUrl: log.evidence.inventoryUrl,
    desktopShot: log.evidence.desktopShot,
    mobileShot: log.evidence.mobileShot,
    dashShot: log.evidence.dashShot,
    ordersShot: log.evidence.ordersShot,
    addShot: log.evidence.addShot,
    editShot: log.evidence.editShot,
    deleteShot: log.evidence.deleteShot,
    validationShot: log.evidence.validationShot,
  } : null,
}, null, 2));
