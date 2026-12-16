import { Suspense } from "react";
import { LastUpdate } from "@/components/LastUpdate";

const DATASET_URL =
  "https://datos.gob.es/es/catalogo/e05068001-precio-de-carburantes-en-las-gasolineras-espanolas";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-page px-4 py-6 text-sm text-muted">
        <p>
          Datos:{" "}
          <a href={DATASET_URL} className="underline underline-offset-2 hover:text-ink">
            Ministerio para la Transición Ecológica y el Reto Demográfico
          </a>
          . Se actualizan una vez al día.
          <Suspense fallback={null}>
            <LastUpdate />
          </Suspense>
        </p>
      </div>
    </footer>
  );
}