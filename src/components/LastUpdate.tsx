import { connection } from "next/server";
import { getLastUpdate } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

export async function LastUpdate() {
  // Without this, Next would try to read the database while building the site, where there's none.
  await connection();
  const lastUpdate = await getLastUpdate();

  if (!lastUpdate) return null;
  return <> Última actualización: {formatDateTime(lastUpdate)}.</>;
}