import { connection } from "next/server";
import { getLastIngest } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

export async function LastUpdate() {
  // Without this, Next would try to read the database while building the site, where there's none.
  await connection();
  // The footer is on every page: if the database fails, it leaves the date out instead of breaking the page.
  const ingest = await getLastIngest().catch(() => null);

  if (!ingest) return null;
  return <> Última actualización: {formatDateTime(ingest.finishedAt)}.</>;
}