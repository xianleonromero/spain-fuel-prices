import { expect, test } from "@playwright/test";

test("opens a station from the results and shows its price chart", async ({ page }) => {
  await page.goto("/?municipio=2119&combustible=gasoleo-a");
  await page.getByRole("link", { name: "CLUN" }).click();

  await expect(page).toHaveURL(/\/gasolinera\/15321\?combustible=gasoleo-a$/);
  await expect(page.getByRole("heading", { level: 1, name: "CLUN" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Evolución del precio de Gasóleo A/ })).toBeVisible();
  await expect(page.locator("#chart-summary")).toContainText("últimos 30 días");

  await expect(page.getByRole("link", { name: "Cómo llegar (Google Maps)" })).toHaveAttribute(
    "href",
    /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=42\.89\d*%2C-8\.70\d*$/,
  );

  await page.getByText("Ver los cambios de precio").click();
  await expect(page.getByRole("table").getByRole("row").nth(1)).toBeVisible();
});

test("switches the chart to 90 days and to another fuel", async ({ page }) => {
  await page.goto("/gasolinera/15321?combustible=gasoleo-a");

  await page.getByRole("link", { name: "90 días" }).click();
  await expect(page).toHaveURL(/dias=90/);
  await expect(page.getByRole("link", { name: "90 días" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#chart-summary")).toContainText("últimos 90 días");

  await page.getByRole("navigation", { name: "Combustible" }).getByRole("link", { name: "Gasolina 95 E5" }).click();
  await expect(page).toHaveURL(/combustible=gasolina-95&dias=90/);
  await expect(page.getByRole("img", { name: /Evolución del precio de Gasolina 95 E5/ })).toBeVisible();
});