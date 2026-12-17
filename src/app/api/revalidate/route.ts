import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { hasBearerSecret } from "@/lib/auth";

// The ingest calls this when it finishes, so the website shows the new prices straight away.
export async function POST(request: NextRequest) {
  if (!hasBearerSecret(request.headers.get("authorization"), process.env.REVALIDATE_SECRET)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  revalidateTag("prices", { expire: 0 });
  revalidateTag("places", { expire: 0 });
  return NextResponse.json({ revalidated: true });
}