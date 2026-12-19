import { connection, NextResponse } from "next/server";
import { pool } from "@/lib/db";

// Docker's HEALTHCHECK (and any uptime monitor) asks this to know whether the app and the database answer.
export async function GET() {
  // Without this, Next would build this route as a static file and never ask the database.
  await connection();
  try {
    await pool.query("SELECT 1");
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
}