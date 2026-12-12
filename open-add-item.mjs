export default async function run(page, ui) {
  // Click Add Item button
  await page.locator('[data-ab-ref="e10"]').click();
  await page.waitForTimeout(1000);
  
  const snapshot = await ui.snapshot();
  return { snapshot };
}