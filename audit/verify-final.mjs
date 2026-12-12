import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://jayjalaram.dpdns.org';
const BYPASS = 'gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const OUT = path.resolve('audit');
const errors = { console: [], page: [], http: [], failed: [] };
let phase = 'boot';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
const page = await context.newPage();
page.on('console', m => { if (m.type() === 'error') errors.console.push({ phase, text: m.text() }); });
page.on('pageerror', e => errors.page.push({ phase, text: String(e) }));
page.on('response', r => { if (r.status() >= 400) errors.http.push({ phase, status: r.status(), method: r.request().method(), type: r.request().resourceType(), url: r.url() }); });
page.on('requestfailed', r => errors.failed.push({ phase, url: r.url(), error: r.failure()?.errorText }));

const out = { errors, shots: {}, views: {} };
const snap = async (name, fullPage) => {
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage });
  out.shots[name] = p;
};
const measure = () => page.evaluate(() => {
  const d = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return { x: Math.round(r.x), right: Math.round(r.right), width: Math.round(r.width), transform: cs.transform, position: cs.position, overflowX: cs.overflowX, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, display: cs.display, whiteSpace: cs.whiteSpace };
  };
  const vw = innerWidth;
  const content = document.querySelector('.workspace-content');
  const title = document.querySelector('.page-title');
  const titleRect = title ? title.getBoundingClientRect() : null;
  const side = document.querySelector('.sidebar');
  const sideRect = side ? side.getBoundingClientRect() : null;
  return {
    url: location.href,
    viewport: { width: vw, height: innerHeight },
    docScrollWidth: document.documentElement.scrollWidth,
    pageOverflows: document.documentElement.scrollWidth > vw + 1,
    sidebar: d('.sidebar'),
    sidebarNavFirstLink: (() => { const l = document.querySelector('.sidebar-link'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: Math.round(r.x), width: Math.round(r.width), text: l.textContent.trim() }; })(),
    main: d('.main-content'),
    header: d('.sticky-header'),
    headerRight: d('.header-right'),
    headerDate: d('.header-date-chip'),
    headerUserInfo: d('.header-user-info'),
    headerUserInfoVisibleWidth: (() => { const el = document.querySelector('.header-user-info'); return el ? Math.round(el.getBoundingClientRect().width) : 0; })(),
    workspaceContent: d('.workspace-content'),
    contentUnderSidebarPx: sideRect && content ? Math.max(0, Math.round(sideRect.right - content.getBoundingClientRect().left)) : 0,
    titleOverlappedPx: sideRect && titleRect ? Math.max(0, Math.round(sideRect.right - titleRect.left)) : 0,
    title: title?.textContent?.trim(),
    tableScrollLeft: document.querySelector('.table-container')?.scrollLeft ?? null,
    tableScrollWidth: document.querySelector('.table-container')?.scrollWidth ?? null,
    tableClientWidth: document.querySelector('.table-container')?.clientWidth ?? null,
    kpiCols: document.querySelector('.kpi-grid') ? getComputedStyle(document.querySelector('.kpi-grid')).gridTemplateColumns : null,
    fontFamilyBody: getComputedStyle(document.body).fontFamily,
    fontStatus: document.fonts.status,
  };
});

try {
  phase = 'login';
  await page.goto(`${BASE}/login?x-vercel-protection-bypass=${BYPASS}`, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await page.waitForSelector('#email', { timeout: 30000 });
  await page.waitForTimeout(1200);
  await snap('login-1280-clean.png', true);
  out.login = { title: await page.title(), url: page.url(), fonts: await page.evaluate(() => document.fonts.status) };

  phase = 'login-submit';
  await page.fill('#email', 'admin@jayjalaram.example.in');
  await page.fill('#password', 'admin123');
  await page.locator('form.auth-form button[type="submit"]').click();
  await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 45000 }).catch(() => {});
  await page.locator('nav[aria-label="Main navigation"]').waitFor({ state: 'visible', timeout: 45000 });
  await page.waitForTimeout(1500);
  out.afterLogin = { url: page.url(), title: await page.title() };

  async function inventoryAt(width, height, key) {
    phase = key;
    await page.setViewportSize({ width, height });
    await page.goto(`${BASE}/?x-vercel-protection-bypass=${BYPASS}#/inventory`, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForSelector('table tbody tr', { timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => { window.scrollTo(0, 0); const tc = document.querySelector('.table-container'); if (tc) tc.scrollLeft = 0; });
    await page.waitForTimeout(300);
    out.views[key] = await measure();
    await snap(`inventory-${width}-clean.png`, true);
    await snap(`inventory-${width}-clean-viewport.png`, false);
  }
  await inventoryAt(768, 900, 'inventory-768');

  phase = 'inventory-360-menu-open';
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${BASE}/?x-vercel-protection-bypass=${BYPASS}#/inventory`, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await page.waitForSelector('table tbody tr', { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.scrollTo(0, 0); const tc = document.querySelector('.table-container'); if (tc) tc.scrollLeft = 0; });
  await page.waitForTimeout(300);
  out.views['inventory-360'] = await measure();
  await snap('inventory-360-clean.png', true);
  await snap('inventory-360-clean-viewport.png', false);

  const menu = page.getByRole('button', { name: /open navigation menu/i });
  out.menuButton = { visible: await menu.isVisible().catch(() => false), count: await menu.count().catch(() => 0) };
  if (out.menuButton.visible) {
    await menu.click();
    await page.waitForTimeout(700);
    out.views['inventory-360-menu-open'] = await measure();
    await snap('inventory-360-menu-open.png', false);
    const scrim = page.locator('.sidebar-scrim');
    out.scrimVisible = await scrim.isVisible().catch(() => false);
    if (out.scrimVisible) await scrim.click({ position: { x: 340, y: 400 } }).catch(() => {});
    await page.waitForTimeout(500);
  }

  for (const [key, hash, w, h] of [['dashboard-768', '#/dashboard', 768, 900], ['dashboard-360', '#/dashboard', 360, 800], ['orders-768', '#/orders', 768, 900], ['orders-360', '#/orders', 360, 800]]) {
    phase = key;
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${BASE}/?x-vercel-protection-bypass=${BYPASS}${hash}`, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.scrollTo(0, 0));
    out.views[key] = await measure();
    out.views[key].heading = await page.locator('.page-title').textContent().catch(() => null);
    out.views[key].emptyStates = await page.locator('.empty-state-title, .empty-state-text').allTextContents().catch(() => []);
    await snap(`${key}.png`, true);
    await snap(`${key}-viewportsize.png`, false);
  }
} catch (e) {
  out.fatal = String(e?.stack || e);
  await page.screenshot({ path: path.join(OUT, 'final-fatal.png'), fullPage: true }).catch(() => {});
} finally {
  fs.writeFileSync(path.join(OUT, 'final-diag.json'), JSON.stringify(out, null, 2));
  await browser.close();
}
console.log(JSON.stringify(out, null, 2));
