import { connection } from "next/server";
import { getLastIngest } from "@/lib/data";
import { formatCount, formatDateTime } from "@/lib/format";

export async function IngestSummary() {
  await connection();

  let ingest;
  try {
    ingest = await getLastIngest();
  } catch {
    return <p className="text-muted">Ahora mismo no se puede consultar la última descarga.</p>;
  }

  if (!ingest) return <p className="text-muted">Todavía no se ha descargado ningún dato.</p>;
  return (
    <p>
      La última descarga terminó el {formatDateTime(ingest.finishedAt)}: {formatCount(ingest.stations)}{" "}
      gasolineras y {formatCount(ingest.changes)} cambios de precio.
    </p>
  );
}