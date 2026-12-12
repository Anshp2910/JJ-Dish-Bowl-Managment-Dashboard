export default async function run(page, ui) {
  // Close the open modal
  await page.locator('[data-ab-ref="e36"]').click();
  await page.waitForTimeout(500);
  
  const snapshot = await ui.snapshot();
  return { snapshot };
}