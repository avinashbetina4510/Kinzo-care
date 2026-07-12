import { test, expect } from "@playwright/test";

test("homepage loads with core navigation and branding", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/KinZo Care/);
  await expect(page.getByRole("link", { name: /Book a Connector/i })).toBeVisible();
  await expect(page.getByRole("navigation")).toBeVisible();
});

test("no console errors on initial homepage load", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(errors, `Console errors: ${errors.join("; ")}`).toEqual([]);
});
