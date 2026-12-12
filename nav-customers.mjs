export default async function run(page, ui) {
  // Click Customers in sidebar
  await page.locator('[data-ab-ref="e3"]').click();
  await page.waitForTimeout(2000);
  
  const snapshot = await ui.snapshot();
  return { snapshot };
}