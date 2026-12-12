import { chromium } from 'playwright';
const B='gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errs = [];
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(`https://jayjalaram.dpdns.org/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle' });
await page.fill('#email', 'admin@jayjalaram.example.in');
await page.fill('#password', 'admin123');
await page.click('form.auth-form button[type=submit]');
await page.waitForURL('https://jayjalaram.dpdns.org/', { timeout: 30000 });
await page.waitForSelector('.table-container');
const m = await page.evaluate(() => {
  const tc = document.querySelector('.table-container');
  const actions = [...document.querySelectorAll('th')].find(t => t.textContent.trim() === 'Actions');
  const r = actions?.getBoundingClientRect();
  return {
    url: location.href,
    vw: innerWidth,
    docScrollWidth: document.documentElement.scrollWidth,
    pageOverflows: document.documentElement.scrollWidth > innerWidth,
    table: { clientWidth: tc.clientWidth, scrollWidth: tc.scrollWidth, scrollLeft: tc.scrollLeft },
    actionsHeaderRight: r ? Math.round(r.right) : null,
    actionsVisibleInViewport: r ? r.left >= 0 && r.right <= innerWidth : null,
    bodyFont: getComputedStyle(document.body).fontFamily,
    rootFontVar: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
    headerRight: Math.round(document.querySelector('.header-right').getBoundingClientRect().right),
  };
});
console.log(JSON.stringify({ m, errs }, null, 2));
await browser.close();
