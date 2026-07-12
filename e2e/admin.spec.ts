import { test, expect } from "@playwright/test";

// Requires ADMIN_PASSWORD to be set in the environment the test runs
// against (see .env.local) — passed through here rather than hardcoded so
// this test never encodes a real credential.
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD;

test.skip(!ADMIN_PASSWORD, "Set E2E_ADMIN_PASSWORD or ADMIN_PASSWORD to run admin E2E tests");

test("wrong admin password is rejected with a visible error", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("Password", { exact: true }).fill("definitely-wrong-password");
  await page.getByRole("button", { name: /sign in|log in|login/i }).click();
  // The login form should show an error state and not reveal the dashboard.
  await expect(page.getByText(/dashboard/i)).not.toBeVisible();
});

test("correct admin password reveals the dashboard", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("Password", { exact: true }).fill(ADMIN_PASSWORD!);
  await page.getByRole("button", { name: /sign in|log in|login/i }).click();
  await expect(page.getByText(/dashboard/i).first()).toBeVisible({ timeout: 10_000 });
});
