export default async function run(page, ui) {
  await ui.fill("@e2", "admin@jayjalaram.example.in");
  await ui.fill("@e3", "admin123");
  await ui.click("@e5");
  await page.waitForTimeout(3000);
  const s = await ui.snapshot();
  return { done: true, snapshot: s };
}
