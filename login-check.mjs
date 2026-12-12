export default async function run(page, ui) {
  // Fill demo credentials and sign in
  await ui.fill('@e1', 'admin@jayjalaram.example.in');
  await ui.fill('@e2', 'admin123');
  await ui.click('@e3');
  await page.waitForTimeout(2000);
  
  // Check what page we're on now
  const afterLogin = await ui.snapshot();
  return { afterLogin };
}