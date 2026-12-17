import { expect, test } from "@playwright/test";

// Both endpoints change data, so without the secret they must not do anything.
test("the endpoints that change data ask for a secret", async ({ request }) => {
  const ingest = await request.get("/api/cron/ingest");
  expect(ingest.status()).toBe(401);

  const wrongSecret = await request.get("/api/cron/ingest", { headers: { Authorization: "Bearer wrong" } });
  expect(wrongSecret.status()).toBe(401);

  const revalidate = await request.post("/api/revalidate");
  expect(revalidate.status()).toBe(401);
});