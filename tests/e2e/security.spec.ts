import { expect, test } from "@playwright/test";

test("every page sends the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();

  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("geolocation=(self)");
});

test("the pages work within the Content Security Policy", async ({ page }) => {
  // The browser reports anything the CSP blocks as a console error.
  const blocked: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("Content Security Policy")) blocked.push(message.text());
  });

  for (const path of ["/", "/?municipio=2119&combustible=gasoleo-a", "/gasolinera/15321", "/acerca", "/no-existe"]) {
    await page.goto(path);
  }
  expect(blocked).toEqual([]);
});