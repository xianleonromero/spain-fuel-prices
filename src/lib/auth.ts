import { timingSafeEqual } from "node:crypto";

// Checks an "Authorization: Bearer <secret>" header. It compares in constant time,
// so the response time doesn't give away how much of the secret matched.
export function hasBearerSecret(header: string | null, secret: string | undefined) {
  if (!secret || !header) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}