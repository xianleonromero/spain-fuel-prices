import { NextResponse, type NextRequest } from "next/server";
import { getMunicipalities } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const provinceId = request.nextUrl.searchParams.get("provincia");

  if (!provinceId || !/^\d{1,2}$/.test(provinceId)) {
    return NextResponse.json({ error: "Provincia no válida" }, { status: 400 });
  }

  const municipalities = await getMunicipalities(provinceId);
  return NextResponse.json(municipalities);
}