export default async function run(page, ui) {
  // Click New Order button in header
  await page.locator('[data-ab-ref="e8"]').click();
  await page.waitForTimeout(1000);
  
  const snapshot = await ui.snapshot();
  return { snapshot };
}