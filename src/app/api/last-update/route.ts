import { connection, NextResponse } from "next/server";
import { getLastIngest } from "@/lib/data";

// A tiny answer the browser asks for every few seconds, to know whether there are new prices.
export async function GET() {
  // Without this, Next would build this route as a static file, with the date of the build.
  await connection();
  const ingest = await getLastIngest();
  return NextResponse.json({ finishedAt: ingest?.finishedAt ?? null });
}