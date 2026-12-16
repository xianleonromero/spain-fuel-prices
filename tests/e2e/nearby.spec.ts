import { expect, test } from "@playwright/test";

test.describe("with permission to use the location", () => {
  // The CLUN station in Ames, from the fixture.
  test.use({ geolocation: { latitude: 42.895278, longitude: -8.7025 }, permissions: ["geolocation"] });

  test("lists the stations around the user", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Buscar cerca de mí" }).click();

    const results = page.getByRole("region", { name: "Gasóleo A a menos de 10 km" });
    await expect(results.getByRole("listitem").first()).toContainText("CLUN");
    await expect(results.getByRole("listitem").first()).toContainText(/A \d+(,\d)? km/);
  });
});

test("explains what to do when the permission is denied", async ({ page }) => {
  // Without permissions, the browser answers as if the user had said no.
  await page.goto("/");
  await page.getByRole("button", { name: "Buscar cerca de mí" }).click();

  await expect(page.getByText("No has dado permiso para usar tu ubicación")).toBeVisible();
});