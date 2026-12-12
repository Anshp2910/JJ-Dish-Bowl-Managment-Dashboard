import { chromium } from 'playwright';
const B='gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await page.goto(`https://jayjalaram.dpdns.org/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle' });
const res = await page.evaluate(() => {
  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const found = [];
  const walk = (rules, sheetHref) => {
    for (const r of rules) {
      if (r.cssRules) walk(r.cssRules, sheetHref);
      if (r.style) {
        const s = r.style.getPropertyValue('--font-sans');
        const d = r.style.getPropertyValue('--font-display');
        if (s || d) found.push({ sheetHref, selector: r.selectorText || r.constructor.name, sans: s, display: d, css: r.cssText.slice(0, 220) });
      }
    }
  };
  for (const s of document.styleSheets) { try { walk(s.cssRules, s.href); } catch {} }
  return {
    root: { sans: root.getPropertyValue('--font-sans'), display: root.getPropertyValue('--font-display'), mono: root.getPropertyValue('--font-mono'), bgCanvas: root.getPropertyValue('--bg-canvas'), textPrimary: root.getPropertyValue('--text-primary'), jjmCream: root.getPropertyValue('--jjm-cream') },
    body: { family: body.fontFamily, color: body.color, background: body.backgroundColor, fontSize: body.fontSize },
    found,
  };
});
console.log(JSON.stringify(res, null, 2));
await browser.close();
