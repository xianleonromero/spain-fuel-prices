import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

function isAuthorized(header: string | null) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !header) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  // Compares in constant time, so the response time doesn't give away how much of the secret matched.
  return expected.length === received.length && timingSafeEqual(expected, received);
}

// The ingest calls this when it finishes, so the website shows the new prices straight away.
export async function POST(request: NextRequest) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  revalidateTag("prices", { expire: 0 });
  revalidateTag("places", { expire: 0 });
  return NextResponse.json({ revalidated: true });
}