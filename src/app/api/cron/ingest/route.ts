import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { hasBearerSecret } from "@/lib/auth";
import { ingest } from "@/lib/ingest";
import { describeError, fetchFromMinistry } from "@/lib/ministry";

// Downloading and saving the whole country takes a while: this is the most Vercel's free plan allows.
export const maxDuration = 300;

// Vercel calls this every 30 minutes (vercel.json) and sends CRON_SECRET in the Authorization header.
export async function GET(request: NextRequest) {
  if (!hasBearerSecret(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const result = await ingest(() => fetchFromMinistry("/EstacionesTerrestres/"));
    revalidateTag("prices", { expire: 0 });
    revalidateTag("places", { expire: 0 });
    return NextResponse.json(result);
  } catch (error) {
    // ingest() has already saved the failure in ingest_runs; this also shows it in Vercel's run history.
    return NextResponse.json({ error: describeError(error) }, { status: 502 });
  }
}