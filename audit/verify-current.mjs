import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://jayjalaram.dpdns.org';
const B = 'gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const OUT = path.resolve('audit');
const errors = { console: [], page: [], http: [], failed: [] };
let phase = 'boot';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on('console', m => { if (m.type() === 'error') errors.console.push({ phase, text: m.text() }); });
page.on('pageerror', e => errors.page.push({ phase, text: String(e) }));
page.on('response', r => { if (r.status() >= 400) errors.http.push({ phase, status: r.status(), method: r.request().method(), type: r.request().resourceType(), url: r.url() }); });
page.on('requestfailed', r => errors.failed.push({ phase, url: r.url(), error: r.failure()?.errorText }));

const report = { startedAt: new Date().toISOString(), checks: [], views: {}, dialogs: {}, errors, screenshots: {} };
const check = (name, pass, detail) => report.checks.push({ name, pass, detail });
const shot = async (name, fullPage = false) => {
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage });
  report.screenshots[name] = p;
  return p;
};
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const measure = () => page.evaluate(() => {
  const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: Math.round(r.x), y: Math.round(r.y), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height), cls: el.className, display: cs.display, visibility: cs.visibility, fontSize: cs.fontSize, fontFamily: cs.fontFamily }; };
  const vw = innerWidth;
  const title = rect('.page-title');
  const side = rect('.sidebar');
  const headerRight = rect('.header-right');
  const date = rect('.header-date, .header-date-chip, .date-chip');
  const userInfo = rect('.header-user-info');
  const tc = document.querySelector('.table-container');
  return {
    url: location.href,
    viewport: { width: vw, height: innerHeight },
    docScrollWidth: document.documentElement.scrollWidth,
    pageOverflows: document.documentElement.scrollWidth > vw + 1,
    title, sidebar: side, headerRight, date, userInfo,
    titleOverlapPx: title && side ? Math.max(0, side.right - title.x) : 0,
    table: tc ? { clientWidth: tc.clientWidth, scrollWidth: tc.scrollWidth } : null,
    bodyFont: getComputedStyle(document.body).fontFamily,
    rootSans: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
    sheets: [...document.styleSheets].map(s => s.href || 'inline'),
    kpiCols: document.querySelector('.kpi-grid') ? getComputedStyle(document.querySelector('.kpi-grid')).gridTemplateColumns : null,
  };
});

try {
  // ---------- 1. Login ----------
  phase = 'login';
  await page.goto(`${BASE}/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('#email', { timeout: 30000 });
  const loginTitle = await page.title();
  const loginFonts = await page.evaluate(() => ({
    bodyFont: getComputedStyle(document.body).fontFamily,
    labelFont: document.querySelector('label') ? getComputedStyle(document.querySelector('label')).fontFamily : null,
    h1Font: document.querySelector('h1') ? getComputedStyle(document.querySelector('h1')).fontFamily : null,
    rootSans: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
  }));
  await shot('current-login-1280.png');
  report.login = { url: page.url(), title: loginTitle, fonts: loginFonts };
  check('Login page loads', /@jayjalaram\.example\.in/i.test(await page.locator('body').innerText()), `title=${JSON.stringify(loginTitle)} url=${page.url()}`);

  await page.fill('#email', 'admin@jayjalaram.example.in');
  await page.fill('#password', 'admin123');
  await Promise.all([
    page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 45000 }).catch(() => {}),
    page.locator('form.auth-form button[type="submit"]').click(),
  ]);
  await page.waitForSelector('nav[aria-label="Main navigation"]', { timeout: 45000 });
  await page.waitForTimeout(2000);
  report.afterLogin = { url: page.url(), title: await page.title() };
  check('Login succeeds into authenticated app', !page.url().includes('/login'), `finalUrl=${page.url()} title=${JSON.stringify(await page.title())}`);

  // ---------- 2/3. Inventory ----------
  phase = 'inventory';
  await page.locator('nav[aria-label="Main navigation"] button', { hasText: 'Inventory' }).click();
  await page.waitForFunction(() => document.querySelector('.page-title')?.textContent?.trim() === 'Inventory', { timeout: 30000 });
  await page.waitForSelector('table tbody tr', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const inventory = await page.evaluate(() => ({
    url: location.href,
    heading: (document.querySelector('.page-title')?.textContent || '').trim(),
    subtitle: (document.querySelector('.page-subtitle')?.textContent || '').trim(),
    kpis: [...document.querySelectorAll('.kpi-card')].map(c => ({ value: (c.querySelector('.kpi-value')?.textContent || '').trim(), label: (c.querySelector('.kpi-label')?.textContent || '').trim() })),
    headers: [...document.querySelectorAll('table thead th')].map(th => (th.textContent || '').replace(/\s+/g, ' ').trim()),
    rows: [...document.querySelectorAll('table tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => (td.textContent || '').replace(/\s+/g, ' ').trim())),
    bodyHasTotalItemCodes: document.body.innerText.includes('Total Item Codes'),
  }));
  report.inventory = inventory;
  const required = ['item code', 'dish qty', 'bowl qty', 'combined rate', 'dish missing rate', 'bowl missing rate', 'actions'];
  const norm = inventory.headers.map(h => h.replace(/\s*\(₹\)/g, '').replace(/\s*\/\s*Pc/gi, '/Pc').toLowerCase());
  const missingHeaders = required.filter(r => !norm.some(h => h.includes(r)));
  check('Inventory required columns present', missingHeaders.length === 0, `headers=${JSON.stringify(inventory.headers)} missing=${JSON.stringify(missingHeaders)}`);
  const s1 = inventory.rows.find(r => r[0] === 'SET-01');
  const s2 = inventory.rows.find(r => r[0] === 'SET-02');
  check('SET-01 Golden Set row', Boolean(s1?.includes('Golden Set')), s1 ? JSON.stringify(s1) : 'not found');
  check('SET-02 Black Set row', Boolean(s2?.includes('Black Set')), s2 ? JSON.stringify(s2) : 'not found');
  const kpiMap = Object.fromEntries(inventory.kpis.map(k => [k.label, k.value]));
  check('KPI Total Item Codes = 2', inventory.bodyHasTotalItemCodes && kpiMap['Total Item Codes'] === '2', `kpis=${JSON.stringify(inventory.kpis)} subtitle=${JSON.stringify(inventory.subtitle)}`);
  check('KPI Total Dishes = 2400', kpiMap['Total Dishes'] === '2400', `card=${JSON.stringify(kpiMap['Total Dishes'])} subtitle=${JSON.stringify(inventory.subtitle)}`);
  check('KPI Total Bowls = 4800', kpiMap['Total Bowls'] === '4800', `card=${JSON.stringify(kpiMap['Total Bowls'])} subtitle=${JSON.stringify(inventory.subtitle)}`);
  report.views.inventory1280 = await measure();
  await shot('current-inventory-1280.png');
  await shot('current-inventory-1280-viewport.png');

  // ---------- 5. Add dialog ----------
  phase = 'add-dialog';
  await page.locator('.page-header button', { hasText: 'Add Item' }).click();
  const addDialog = page.locator('[role="dialog"]');
  await addDialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(400);
  const addInfo = await addDialog.evaluate(d => ({
    title: (d.querySelector('.modal-title')?.textContent || '').trim(),
    labels: [...d.querySelectorAll('label')].map(l => (l.textContent || '').replace(/\s+/g, ' ').trim()),
    inputs: [...d.querySelectorAll('input')].map(i => ({ id: i.id, type: i.type, value: i.value })),
    buttons: [...d.querySelectorAll('button')].map(b => (b.textContent || '').trim() || b.getAttribute('aria-label')),
  }));
  report.dialogs.add = addInfo;
  const addFields = ['Item Code', 'Item Name', 'Dish Quantity', 'Bowl Quantity', 'Combined Rate', 'Dish Missing Rate', 'Bowl Missing Rate'];
  const missingAdd = addFields.filter(f => !addInfo.labels.some(l => l.toLowerCase().includes(f.toLowerCase())));
  check('Add dialog fields present', addInfo.title === 'Add Inventory Item' && missingAdd.length === 0, `title=${JSON.stringify(addInfo.title)} missing=${JSON.stringify(missingAdd)} labels=${JSON.stringify(addInfo.labels)}`);
  await shot('current-inventory-add-dialog-1280.png');
  const writes = [];
  const onReq = req => { if (req.method() !== 'GET' && /inventory/i.test(req.url())) writes.push(`${req.method()} ${req.url()}`); };
  page.on('request', onReq);
  await addDialog.locator('.modal-footer button', { hasText: 'Add Item' }).click();
  await page.waitForTimeout(700);
  const validationErrors = await addDialog.locator('.form-error').allInnerTexts();
  page.off('request', onReq);
  report.dialogs.addValidation = { errors: validationErrors, writes };
  check('Add dialog validation, no write', validationErrors.length >= 2 && writes.length === 0, `errors=${JSON.stringify(validationErrors)} writes=${JSON.stringify(writes)}`);
  await shot('current-inventory-add-validation-1280.png');
  await addDialog.locator('.modal-footer button', { hasText: 'Cancel' }).click();
  await addDialog.waitFor({ state: 'hidden', timeout: 10000 });
  check('Add dialog canceled, rows unchanged', (await page.locator('table tbody tr').count()) === 2, `rows=${await page.locator('table tbody tr').count()}`);

  // ---------- 6. Edit dialog ----------
  phase = 'edit-dialog';
  await page.locator('button[aria-label="Edit Golden Set"]').click();
  const editDialog = page.locator('[role="dialog"]');
  await editDialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(300);
  const editInfo = await editDialog.evaluate(d => {
    const values = {}; d.querySelectorAll('input').forEach(i => { values[i.id || i.type] = i.value; });
    return { title: (d.querySelector('.modal-title')?.textContent || '').trim(), values };
  });
  report.dialogs.edit = editInfo;
  check('Edit SET-01 prefilled', editInfo.values.iCode === 'SET-01' && editInfo.values.iName === 'Golden Set' && editInfo.values.iDishQty === '1200' && editInfo.values.iBowlQty === '2400' && editInfo.values.iPrice === '10' && editInfo.values.iDishMissing === '100' && editInfo.values.iBowlMissing === '20', JSON.stringify(editInfo));
  await shot('current-inventory-edit-1280.png');
  await editDialog.locator('.modal-footer button', { hasText: 'Cancel' }).click();
  await editDialog.waitFor({ state: 'hidden', timeout: 10000 });

  // ---------- 7. Delete confirm ----------
  phase = 'delete-dialog';
  await page.locator('button[aria-label="Delete Golden Set"]').click();
  const delDialog = page.locator('[role="dialog"]');
  await delDialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(300);
  const delInfo = await delDialog.evaluate(d => ({
    title: (d.querySelector('.modal-title')?.textContent || '').trim(),
    body: (d.querySelector('.confirm-body')?.textContent || '').replace(/\s+/g, ' ').trim(),
    buttons: [...d.querySelectorAll('button')].map(b => (b.textContent || '').trim() || b.getAttribute('aria-label')),
  }));
  report.dialogs.delete = delInfo;
  check('Delete confirm appears', /Delete Golden Set\?/.test(delInfo.title) && delInfo.body.includes('SET-01'), JSON.stringify(delInfo));
  await shot('current-inventory-delete-1280.png');
  await delDialog.locator('.modal-footer button', { hasText: 'Cancel' }).click();
  await delDialog.waitFor({ state: 'hidden', timeout: 10000 });
  await page.waitForTimeout(500);
  check('Delete canceled, SET-01 preserved', (await page.locator('table tbody tr').count()) === 2 && (await page.locator('table tbody tr', { hasText: 'SET-01' }).count()) === 1, `rows=${await page.locator('table tbody tr').count()}`);

  // ---------- 4. 768 / 360 layouts ----------
  phase = 'layout-768';
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => { location.hash = '#/inventory'; });
  await page.waitForTimeout(1500);
  report.views.inventory768 = await measure();
  await shot('current-inventory-768.png', true);
  await shot('current-inventory-768-viewport.png');
  check('No page overflow at 768', !report.views.inventory768.pageOverflows, `doc=${report.views.inventory768.docScrollWidth} vw=768 headerRight=${report.views.inventory768.headerRight?.right}`);

  phase = 'layout-360';
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(1500);
  report.views.inventory360 = await measure();
  await shot('current-inventory-360.png', true);
  await shot('current-inventory-360-viewport.png');
  check('No page overflow at 360', !report.views.inventory360.pageOverflows, `doc=${report.views.inventory360.docScrollWidth} vw=360 headerRight=${report.views.inventory360.headerRight?.right}`);
  if (await page.locator('[aria-label="Open navigation menu"]').isVisible()) {
    await page.locator('[aria-label="Open navigation menu"]').click();
    await page.waitForTimeout(600);
    report.views.menuOpen360 = await page.evaluate(() => {
      const aside = document.querySelector('.sidebar'); const linkText = document.querySelector('.sidebar-link-text'); const scrim = document.querySelector('.sidebar-scrim');
      const ar = aside.getBoundingClientRect(); const lr = linkText?.getBoundingClientRect(); const cs = linkText ? getComputedStyle(linkText) : null;
      return { cls: aside.className, width: Math.round(ar.width), right: Math.round(ar.right), linkText: linkText ? { x: Math.round(lr.x), right: Math.round(lr.right), width: Math.round(lr.width), display: cs.display, visibility: cs.visibility } : null, scrim: scrim ? { x: Math.round(scrim.getBoundingClientRect().x), width: Math.round(scrim.getBoundingClientRect().width), visible: scrim.getBoundingClientRect().width > 0 } : null };
    });
    await shot('current-inventory-360-menu-open.png');
    const scrim = page.locator('.sidebar-scrim');
    if (await scrim.isVisible().catch(() => false)) await scrim.click();
    await page.waitForTimeout(300);
  }

  // ---------- 9. Dashboard / Orders at 1280, 768, 360 ----------
  for (const [name, hash, heading] of [['dashboard', '#/dashboard', 'Executive Dashboard'], ['orders', '#/orders', 'Order Tracking']]) {
    phase = name;
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForFunction(h => document.querySelector('.page-title')?.textContent?.trim() === h, heading, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const info = await page.evaluate(() => ({
      url: location.href,
      heading: (document.querySelector('.page-title')?.textContent || '').trim(),
      emptyStates: [...document.querySelectorAll('.empty-state-title, .empty-state-text')].map(e => (e.textContent || '').replace(/\s+/g, ' ').trim()),
      tableRows: document.querySelectorAll('table tbody tr').length,
    }));
    report.views[name + '1280'] = { ...info, ...(await measure()) };
    await shot(`current-${name}-1280.png`, name === 'dashboard');
    for (const width of [768, 360]) {
      phase = `${name}-${width}`;
      await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
      await page.waitForTimeout(1000);
      report.views[`${name}${width}`] = await measure();
      await shot(`current-${name}-${width}.png`, true);
      await shot(`current-${name}-${width}-viewport.png`);
    }
    if (name === 'dashboard') check('Dashboard empty state renders', /No revenue recorded yet/i.test(info.emptyStates.join(' ')) && /No active orders/i.test(info.emptyStates.join(' ')), JSON.stringify(info));
    else check('Orders empty state renders', /No orders yet/i.test(info.emptyStates.join(' ')) && info.tableRows === 0, JSON.stringify(info));
  }

  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'current-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ checks: report.checks, inventory: report.inventory, views: report.views, dialogs: report.dialogs, errors: report.errors, login: report.login, afterLogin: report.afterLogin }, null, 2));
} catch (e) {
  report.fatal = String(e && e.stack || e);
  fs.writeFileSync(path.join(OUT, 'current-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ fatal: report.fatal, checks: report.checks, errors: report.errors }, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
