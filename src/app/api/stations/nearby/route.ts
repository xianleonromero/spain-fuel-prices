import { NextResponse, type NextRequest } from "next/server";
import { getNearbyStations } from "@/lib/queries";
import { parseNearbyParams } from "@/lib/search-params";

export async function GET(request: NextRequest) {
  const filters = parseNearbyParams(request.nextUrl.searchParams);

  if (!filters) {
    return NextResponse.json({ error: "Ubicación o combustible no válidos" }, { status: 400 });
  }

  const result = await getNearbyStations(filters.center, filters.fuel);
  return NextResponse.json(result);
}