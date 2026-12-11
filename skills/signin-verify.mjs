export default async function run(page, ui) {
  const snap = await ui.snapshot();
  const email = snap.match(/@(e\d+) textbox "Email address"/)?.[1];
  const password = snap.match(/@(e\d+) textbox "Password"/)?.[1];
  const submit = snap.match(/@(e\d+) button "Sign in"/)?.[1];
  if (!email || !password || !submit) return { error: "form elements not found", snap };
  await ui.fill(email, "admin@jayjalaram.example.in");
  await ui.fill(password, "admin123");
  await ui.click(submit);
  await page.waitForTimeout(2500);
  const after = await ui.snapshot({ full: true });
  return { submitted: true, after };
}
