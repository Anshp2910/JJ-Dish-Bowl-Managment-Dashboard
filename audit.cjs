const { chromium } = require('playwright');
const routes = [
  { path: '/login', name: 'login', auth: false },
  { path: '/', name: 'dashboard', auth: true },
  { path: '/#/orders', name: 'orders', auth: true },
  { path: '/#/customers', name: 'customers', auth: true },
  { path: '/#/inventory', name: 'inventory', auth: true },
];
const viewports = [
  { width: 1280, height: 720, name: 'desktop' },
  { width: 768, height: 1024, name: 'tablet' },
  { width: 375, height: 667, name: 'mobile' },
];
const credentials = { email: 'admin@jayjalaram.example.in', password: 'admin123' };

async function audit() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  
  for (const route of routes) {
    for (const vp of viewports) {
      const page = await browser.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const consoleLogs = [];
      const networkErrors = [];
      
      page.on('console', msg => consoleLogs.push({ type: msg.type(), text: msg.text() }));
      page.on('requestfailed', req => networkErrors.push({ url: req.url(), failure: req.failure()?.errorText }));
      
      try {
        await page.goto('http://localhost:3000' + route.path, { waitUntil: 'networkidle', timeout: 15000 });
        
        if (route.auth) {
          const isLogin = page.url().includes('/login');
          if (isLogin) {
            await page.fill('input[type="email"]', credentials.email);
            await page.fill('input[type="password"]', credentials.password);
            await page.click('button[type="submit"]');
            // Wait for navigation away from login page
            await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 15000 });
            // Wait for app to load
            await page.waitForLoadState('networkidle', { timeout: 10000 });
            // Now navigate to the hash route if not dashboard
            if (route.path !== '/') {
              await page.goto('http://localhost:3000' + route.path, { waitUntil: 'networkidle', timeout: 10000 });
            }
          }
        }
        
        await page.waitForTimeout(1000);
        await page.screenshot({ fullPage: true, path: 'audit-' + route.name + '-' + vp.name + '.png' });
        
        const bodyText = await page.locator('body').innerText();
        const hasContent = bodyText.trim().length > 50;
        
        results.push({
          route: route.name,
          path: route.path,
          viewport: vp.name,
          width: vp.width,
          height: vp.height,
          url: page.url(),
          hasContent,
          consoleErrors: consoleLogs.filter(l => l.type === 'error'),
          consoleWarnings: consoleLogs.filter(l => l.type === 'warning'),
          networkErrors,
        });
        
        console.log('OK ' + route.name + ' @ ' + vp.name + ' (' + vp.width + 'x' + vp.height + ')');
      } catch (e) {
        results.push({
          route: route.name,
          path: route.path,
          viewport: vp.name,
          width: vp.width,
          height: vp.height,
          error: e.message,
          consoleErrors: consoleLogs.filter(l => l.type === 'error'),
          consoleWarnings: consoleLogs.filter(l => l.type === 'warning'),
          networkErrors,
        });
        console.log('FAIL ' + route.name + ' @ ' + vp.name + ': ' + e.message);
      }
      
      await page.close();
    }
  }
  
  await browser.close();
  console.log('\n=== SUMMARY ===');
  results.forEach(r => {
    if (r.error) {
      console.log(r.route + ' @ ' + r.viewport + ': ERROR - ' + r.error);
    } else {
      const issues = [];
      if (r.consoleErrors.length) issues.push(r.consoleErrors.length + ' console errors');
      if (r.networkErrors.length) issues.push(r.networkErrors.length + ' network errors');
      if (!r.hasContent) issues.push('little/no content');
      console.log(r.route + ' @ ' + r.viewport + ': ' + (issues.length ? 'ISSUES - ' + issues.join(', ') : 'OK'));
    }
  });
  
  require('fs').writeFileSync('audit-results.json', JSON.stringify(results, null, 2));
}

audit().catch(console.error);