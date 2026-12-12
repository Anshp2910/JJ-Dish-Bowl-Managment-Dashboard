export default async function run(page, ui) {
  // Click Inventory in sidebar
  await page.locator('[data-ab-ref="e4"]').click();
  await page.waitForTimeout(2000);
  
  const snapshot = await ui.snapshot();
  return { snapshot };
}