export default async function run(page, ui) {
  // Fill demo credentials and sign in
  await page.locator('[data-ab-ref="e1"]').fill('admin@jayjalaram.example.in');
  await page.locator('[data-ab-ref="e2"]').fill('admin123');
  await page.locator('[data-ab-ref="e3"]').click();
  await page.waitForTimeout(3000);
  
  // Check what page we're on now
  const afterLogin = await ui.snapshot();
  return { afterLogin };
}