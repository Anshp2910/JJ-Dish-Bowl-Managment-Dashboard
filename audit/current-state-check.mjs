import { chromium } from 'playwright';
const B='gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errs = []; const bad = [];
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) bad.push({ status: r.status(), url: r.url() }); });
const login = await page.goto(`https://jayjalaram.dpdns.org/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle' });
const loginInfo = await page.evaluate(() => ({
  sheets: [...document.styleSheets].map(s => s.href || 'inline'),
  rootVar: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
  bodyFont: getComputedStyle(document.body).fontFamily,
  labelFont: getComputedStyle(document.querySelector('label')).fontFamily,
  h1Font: getComputedStyle(document.querySelector('h1')).fontFamily,
}));
const loginHeaders = login.headers();
await page.fill('#email', 'admin@jayjalaram.example.in');
await page.fill('#password', 'admin123');
await page.click('form.auth-form button[type=submit]');
await page.waitForURL('https://jayjalaram.dpdns.org/', { timeout: 30000 });
await page.waitForTimeout(1500);
await page.goto(`https://jayjalaram.dpdns.org/?x-vercel-protection-bypass=${B}#/inventory`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
const inv = await page.evaluate(() => {
  const tc = document.querySelector('.table-container');
  const headers = [...document.querySelectorAll('thead th')].map(t => t.textContent.trim());
  const rows = [...document.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent.trim()));
  const kpis = [...document.querySelectorAll('.kpi-card, .stat-card, [class*="kpi"]')].slice(0, 10).map(c => c.textContent.replace(/\s+/g,' ').trim());
  return {
    url: location.href,
    title: document.title,
    sheets: [...document.styleSheets].map(s => s.href || 'inline'),
    rootVar: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
    rootDisplay: getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim(),
    bodyFont: getComputedStyle(document.body).fontFamily,
    cellFont: getComputedStyle(document.querySelector('td')).fontFamily,
    headers, rows,
    table: tc ? { clientWidth: tc.clientWidth, scrollWidth: tc.scrollWidth } : null,
    docScrollWidth: document.documentElement.scrollWidth,
    subtitle: document.querySelector('.page-subtitle, .subtitle, p')?.textContent.trim().slice(0, 160),
    kpis,
  };
});
await page.screenshot({ path: 'audit/inventory-1280-current.png' });
await page.goto(`https://jayjalaram.dpdns.org/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.screenshot({ path: 'audit/login-1280-current.png' });
console.log(JSON.stringify({ loginInfo, loginHeaders: { 'x-vercel-id': loginHeaders['x-vercel-id'], 'x-matched-path': loginHeaders['x-matched-path'], age: loginHeaders['age'], 'cache-control': loginHeaders['cache-control'], etag: loginHeaders['etag'] }, inv, errs, bad }, null, 2));
await browser.close();
