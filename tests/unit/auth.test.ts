import { describe, expect, it } from "vitest";
import { hasBearerSecret } from "../../src/lib/auth.ts";

describe("hasBearerSecret", () => {
  it("accepts the right secret", () => {
    expect(hasBearerSecret("Bearer s3cret", "s3cret")).toBe(true);
  });

  it("rejects a wrong or missing header", () => {
    expect(hasBearerSecret("Bearer nope", "s3cret")).toBe(false);
    expect(hasBearerSecret("s3cret", "s3cret")).toBe(false);
    expect(hasBearerSecret(null, "s3cret")).toBe(false);
  });

  it("rejects everything when the secret isn't configured", () => {
    expect(hasBearerSecret("Bearer ", "")).toBe(false);
    expect(hasBearerSecret("Bearer undefined", undefined)).toBe(false);
  });
});