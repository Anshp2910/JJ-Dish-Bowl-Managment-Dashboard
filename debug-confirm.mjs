import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message.slice(0, 400)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERR:', m.text().slice(0, 300)); });
await page.route(/https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\/.*/, (r) => r.abort());
await page.request.post('http://localhost:3001/api/reset');
await page.goto('http://localhost:5173/#/orders', { waitUntil: 'networkidle' });
await page.waitForSelector('.table tbody tr');
await page.waitForTimeout(1200);

const click = (txt, scope) => page.evaluate(([t, s]) => {
  const root = document.querySelector(s) || document;
  const el = [...root.querySelectorAll('button')].find((b) => b.textContent.includes(t) && b.offsetParent !== null);
  if (!el) throw new Error('not found: ' + t);
  el.click();
  return true;
}, [txt, scope || '.modal-footer']);

await page.evaluate(() => {
  const row = [...document.querySelectorAll('.table tbody tr')].find((r) => r.textContent.includes('ORD-1028'));
  const btn = [...row.querySelectorAll('button')].find((b) => b.textContent.includes('Track / Return'));
  btn?.click();
});
await page.waitForSelector('.modal');
await page.waitForTimeout(600);

await click('Mark Dispatched / Out');
await page.waitForTimeout(1500);
await click('Move to Return Inspection');
await page.waitForTimeout(1500);
console.log('footer badge:', await page.locator('.modal-footer .badge').first().textContent());

// set DSH-04 returned qty = 8
await page.evaluate(() => {
  const row = [...document.querySelectorAll('.modal .table tbody tr')].find((r) => r.textContent.includes('DSH-04'));
  const input = row.querySelector('input.audit-qty-input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, '8');
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForTimeout(400);
console.log('summary pre-confirm:', (await page.locator('.payment-summary').textContent()).slice(0, 120));

await click('Confirm Return');
await page.waitForTimeout(400);
console.log('ack bar:', await page.locator('.modal-ack-bar').count());
try {
  await click('Confirm — record charges');
} catch (e) {
  console.log('confirm click failed:', e.message);
}
await page.waitForTimeout(2500);
console.log('toasts:', await page.locator('.toast').allTextContents());
console.log('modal count:', await page.locator('.modal').count());
console.log('summary post:', await page.locator('.payment-summary').textContent().catch((e) => 'ERR ' + e.message.slice(0, 80)));
await browser.close();