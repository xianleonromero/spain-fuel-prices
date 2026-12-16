import { expect, test } from "@playwright/test";

test("a station that doesn't exist shows its own page and isn't indexed", async ({ page }) => {
  await page.goto("/gasolinera/99999999");

  await expect(page.getByRole("heading", { name: "No encontramos esta gasolinera" })).toBeVisible();
  // With Cache Components the status is 200, so the noindex is what keeps it out of Google.
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("an unknown address answers 404", async ({ page }) => {
  const response = await page.goto("/no-existe");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
});