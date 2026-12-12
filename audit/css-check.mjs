import { chromium } from 'playwright';
const BASE = 'https://jayjalaram.dpdns.org';
const B = 'gMGYdlmlHV5cc6xpnrA2veNwbHbWhMw2';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await page.goto(`${BASE}/login?x-vercel-protection-bypass=${B}`, { waitUntil: 'networkidle' });
const info = await page.evaluate(() => {
  const sheets = [...document.styleSheets].map(s => s.href || 'inline');
  const vars = [];
  let bodyRule = null;
  for (const s of document.styleSheets) {
    let rules; try { rules = s.cssRules; } catch { continue; }
    for (const r of rules) {
      if (r.selectorText === ':root') {
        const sans = r.style.getPropertyValue('--font-sans');
        const display = r.style.getPropertyValue('--font-display');
        if (sans || display) vars.push({ href: s.href, sans, display, cssText: r.cssText.slice(0, 300) });
      }
      if (r.selectorText === 'body' && r.style.getPropertyValue('font-family')) bodyRule = { href: s.href, family: r.style.getPropertyValue('font-family') };
      if (r.cssText && r.cssText.includes('--font-sans') && r.selectorText !== ':root') vars.push({ href: s.href, selector: r.selectorText, snippet: r.cssText.slice(0, 200) });
    }
  }
  return { sheets, vars, bodyRule };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
