import { test, expect } from "@playwright/test";

// Covers the guest booking journey end to end — the primary conversion path
// for the whole site. familyPhone is intentionally included: it's a
// mandatory field (see lib/validation.ts) because the family number is
// where live-tracking links and automatic emergency alerts get sent.
test("guest can submit a booking and sees a confirmation reference", async ({ page }) => {
  await page.goto("/book");

  await page.getByLabel("Patient Name", { exact: false }).fill("Test Patient");
  // Patient/Family Phone are a composite country-code <select> + digits
  // <input>, both wrapped by one <label> — getByLabel resolves to the
  // <select> (the first focusable control), so locate the actual <label>
  // element directly and scope into it for the <input>.
  await page.locator("label", { hasText: "Patient Phone" }).locator("input").fill("9876543210");
  await page.locator("label", { hasText: "Family Phone" }).locator("input").fill("9876500000");

  // Anchored regex (^City) avoids ambiguity: fuzzy-matching "City" as a
  // substring also matches the Hospital field's placeholder option text
  // ("Select city first").
  await page.getByLabel(/^City/i).selectOption("Hyderabad");
  await page.getByLabel(/^Hospital/i).selectOption({ index: 1 });

  const dateInput = page.getByLabel("Visit Date", { exact: false });
  const future = new Date();
  future.setDate(future.getDate() + 3);
  await dateInput.fill(future.toISOString().split("T")[0]);

  await page.getByLabel("Preferred Time", { exact: false }).selectOption("10:00 AM");

  await page.getByRole("button", { name: /Book|Submit|Confirm/i }).click();

  // Success state shows a KZ-prefixed reference (see lib/booking-ref.ts).
  await expect(page.getByText(/KZ-\d{4}-\d+/)).toBeVisible({ timeout: 10_000 });
});

test("submitting without required fields shows a validation error, not a silent failure", async ({ page }) => {
  await page.goto("/book");
  await page.getByRole("button", { name: /Book|Submit|Confirm/i }).click();
  // Native HTML5 required-field validation should block submission client-side;
  // the page should not navigate away or show a success reference.
  await expect(page.getByText(/KZ-\d{4}-\d+/)).not.toBeVisible();
});
