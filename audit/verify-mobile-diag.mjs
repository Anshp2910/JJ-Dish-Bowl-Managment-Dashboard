import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://jayjalaram.dpdns.org';
const BYPASS = 'gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const OUT = path.resolve('audit');

const consoleErrors = [];
const pageErrors = [];
const httpErrors = [];
const requestFailures = [];
let phase = 'startup';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
const page = await context.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push({ phase, url: page.url(), text: m.text(), location: m.location() }); });
page.on('pageerror', (e) => pageErrors.push({ phase, url: page.url(), text: String(e?.stack || e) }));
page.on('response', (r) => { if (r.status() >= 400) httpErrors.push({ phase, status: r.status(), method: r.request().method(), resourceType: r.request().resourceType(), url: r.url() }); });
page.on('requestfailed', (r) => requestFailures.push({ phase, url: r.url(), method: r.method(), failure: r.failure()?.errorText }));

const result = { cookies: null, login: null, desktop: null, mobile: null, consoleErrors, pageErrors, httpErrors, requestFailures, screenshots: {} };
const shot = async (name, fullPage = true) => {
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage });
  result.screenshots[name] = p;
  return p;
};

try {
  phase = 'login';
  await page.goto(`${BASE}/login?x-vercel-protection-bypass=${BYPASS}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForSelector('#email', { timeout: 30000 });
  const cookies = await context.cookies();
  result.cookies = cookies.map(c => ({ name: c.name, domain: c.domain, secure: c.secure }));
  await page.waitForTimeout(2000);
  await shot('login-1280-clean.png');

  await page.fill('#email', 'admin@jayjalaram.example.in');
  await page.fill('#password', 'admin123');
  await Promise.all([
    page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 45000 }).catch(() => {}),
    page.locator('form.auth-form button[type="submit"]').click(),
  ]);
  await page.locator('nav[aria-label="Main navigation"]').waitFor({ state: 'visible', timeout: 45000 });
  await page.waitForTimeout(1800);
  result.login = { url: page.url(), title: await page.title() };

  phase = 'inventory-desktop';
  await page.goto(`${BASE}/#/inventory`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForSelector('table tbody tr', { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('inventory-desktop-1280.png');

  result.desktop = await page.evaluate(() => {
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), right: Math.round(r.right), width: Math.round(r.width), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflowX: getComputedStyle(el).overflowX }; };
    const tc = document.querySelector('.table-container');
    const headers = [...document.querySelectorAll('table thead th')].map(th => {
      const r = th.getBoundingClientRect();
      return { text: th.textContent.trim(), right: Math.round(r.right), width: Math.round(r.width) };
    });
    return {
      viewport: innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      pageOverflows: document.documentElement.scrollWidth > innerWidth + 1,
      tableContainer: rect(tc),
      table: rect(document.querySelector('table')),
      lastHeader: headers[headers.length - 1],
      actionsHeader: headers.find(h => /Actions/i.test(h.text)),
      headers,
    };
  });

  // scroll the table container fully right to prove Actions/last columns exist
  await page.evaluate(() => { const tc = document.querySelector('.table-container'); if (tc) tc.scrollLeft = tc.scrollWidth; });
  await page.waitForTimeout(400);
  await shot('inventory-desktop-1280-table-scrolled-right.png');

  phase = 'inventory-mobile';
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${BASE}/#/inventory`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForSelector('table tbody tr', { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  result.mobile = await page.evaluate(() => {
    const vw = innerWidth;
    const describe = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      let sel = el.tagName.toLowerCase();
      if (el.id) sel += `#${el.id}`;
      if (el.className && typeof el.className === 'string') sel += '.' + el.className.trim().split(/\s+/).slice(0, 4).join('.');
      return {
        selector: sel,
        x: Math.round(r.x), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width),
        position: cs.position, display: cs.display, transform: cs.transform,
        marginLeft: cs.marginLeft, paddingLeft: cs.paddingLeft, minWidth: cs.minWidth, whiteSpace: cs.whiteSpace,
        overflowX: cs.overflowX, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
      };
    };
    const key = ['.sidebar', '.main-content', '.sticky-header', '.header-left', '.header-right', '.header-date-chip', '.header-user', '.header-user-info', '.workspace', '.workspace-content', '.page-header', '.kpi-grid', '.search-bar', '.table-container', '.page-title', '.page-subtitle']
      .map(s => ({ s, v: describe(document.querySelector(s)) }));

    const offenders = [];
    document.querySelectorAll('body *').forEach((el) => {
      if (el.closest('.table-container')) return; // internal scroll is allowed
      if (el.closest('.sidebar')) return; // fixed overlay, analyzed separately
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > vw + 0.5) && getComputedStyle(el).position !== 'fixed') {
        const d = describe(el);
        // only record the outermost offenders (skip if an ancestor is already recorded wider)
        offenders.push(d);
      }
    });
    // dedupe by right/width, take top-most by shortest selector tree depth
    const seen = new Set();
    const unique = offenders.filter(o => { const k = `${o.selector}|${o.right}|${o.width}`; if (seen.has(k)) return false; seen.add(k); return true; });
    const bodyChildren = [...document.body.children].map(describe);
    const rootChildren = [...document.getElementById('__next')?.children || []].map(describe);
    return {
      href: location.href,
      viewportWidth: vw,
      scrollX: window.scrollX,
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      pageOverflows: document.documentElement.scrollWidth > vw + 1,
      keyElements: key,
      bodyChildren,
      rootChildren,
      offenderCount: unique.length,
      offenders: unique.sort((a, b) => b.right - a.right).slice(0, 30),
    };
  });

  await shot('inventory-mobile-360.png');
  await page.screenshot({ path: path.join(OUT, 'inventory-mobile-360-viewport.png'), fullPage: false });
  result.screenshots['inventory-mobile-360-viewport.png'] = path.join(OUT, 'inventory-mobile-360-viewport.png');

  // mobile dashboard/orders quick check
  phase = 'mobile-dashboard';
  await page.goto(`${BASE}/#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(2500);
  result.mobileDashboard = await page.evaluate(() => ({
    docScrollWidth: document.documentElement.scrollWidth,
    viewportWidth: innerWidth,
    heading: document.querySelector('.page-title')?.textContent?.trim(),
    emptyStates: [...document.querySelectorAll('.empty-state-title, .empty-state-text')].map(e => e.textContent.replace(/\s+/g, ' ').trim()),
  }));
  await shot('dashboard-mobile-360.png');

  phase = 'mobile-orders';
  await page.goto(`${BASE}/#/orders`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(2500);
  result.mobileOrders = await page.evaluate(() => ({
    docScrollWidth: document.documentElement.scrollWidth,
    viewportWidth: innerWidth,
    heading: document.querySelector('.page-title')?.textContent?.trim(),
    emptyStates: [...document.querySelectorAll('.empty-state-title, .empty-state-text')].map(e => e.textContent.replace(/\s+/g, ' ').trim()),
  }));
  await shot('orders-mobile-360.png');
} catch (e) {
  result.fatal = String(e?.stack || e);
} finally {
  fs.writeFileSync(path.join(OUT, 'mobile-diag.json'), JSON.stringify(result, null, 2));
  await browser.close();
}
console.log(JSON.stringify(result, null, 2));
