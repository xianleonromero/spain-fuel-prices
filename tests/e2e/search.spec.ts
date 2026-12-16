import { expect, test } from "@playwright/test";

// Ames (A Coruña) has three stations in the fixture: CLUN 1,639 €, GALP 1,659 € and GALP 1,739 € for Gasóleo A.

// The price comes first in each card. Intl puts a non-breaking space before the €, which \s also matches.
function firstPrice(text: string) {
  const match = text.match(/(\d+,\d{3})\s€/);
  if (!match) throw new Error(`No price in: ${text}`);
  return Number(match[1].replace(",", "."));
}

test("finds the cheapest stations of a municipality and keeps the filters in the URL", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Provincia", { exact: true }).selectOption({ label: "Coruña (A)" });
  await page.getByLabel("Municipio", { exact: true }).selectOption({ label: "Ames" });
  await page.getByLabel("Combustible", { exact: true }).selectOption({ label: "Gasóleo A" });
  await page.getByRole("button", { name: "Buscar", exact: true }).click();

  await expect(page).toHaveURL(/\?municipio=2119&combustible=gasoleo-a$/);
  const results = page.getByRole("region", { name: "Gasóleo A en Ames" });
  await expect(results.getByRole("listitem")).toHaveCount(3);

  const prices = (await results.getByRole("listitem").allInnerTexts()).map(firstPrice);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
  await expect(results.getByRole("listitem").first()).toContainText("CLUN");

  // After reloading, the page and the form still show the same search.
  await page.reload();
  await expect(results.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByLabel("Municipio", { exact: true })).toHaveValue("2119");
  await expect(page.getByLabel("Combustible", { exact: true })).toHaveValue("gasoleo-a");
});

test("reads the filters from a shared link", async ({ page }) => {
  await page.goto("/?municipio=2119&combustible=gasolina-95");

  await expect(page.getByRole("heading", { name: "Gasolina 95 E5 en Ames" })).toBeVisible();
  await expect(page.getByLabel("Provincia", { exact: true })).toHaveValue("15");
  await expect(page.getByLabel("Combustible", { exact: true })).toHaveValue("gasolina-95");
});

test("says so when the municipality doesn't exist", async ({ page }) => {
  await page.goto("/?municipio=999999&combustible=gasoleo-a");

  await expect(page.getByText("No encontramos ese municipio")).toBeVisible();
});