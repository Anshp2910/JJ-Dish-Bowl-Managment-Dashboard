import { chromium } from 'playwright';
const BASE = 'https://jayjalaram.dpdns.org';
const B = 'gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await page.goto(`${BASE}/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle' });
await page.waitForSelector('#email'); await page.waitForTimeout(2000);
const fonts = await page.evaluate(() => {
  const probe = (sel) => { const el = document.querySelector(sel); return el ? { sel, family: getComputedStyle(el).fontFamily, size: getComputedStyle(el).fontSize } : { sel, missing: true }; };
  return {
    body: probe('body'), h1: probe('h1'), label: probe('label'), button: probe('form.auth-form button[type=submit]'),
    checks: {
      jakarta400: document.fonts.check('400 14px "Plus Jakarta Sans"'),
      jakarta600: document.fonts.check('600 14px "Plus Jakarta Sans"'),
      fraunces: document.fonts.check('400 24px "Fraunces"'),
    },
    loaded: [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} ${f.weight}`).slice(0, 12),
    cssVarSans: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
    cssVarDisplay: getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim(),
    sheetCount: document.styleSheets.length,
  };
});
console.log(JSON.stringify(fonts, null, 2));
await page.screenshot({ path: 'audit/login-fonts-1280.png', fullPage: false });
await browser.close();
