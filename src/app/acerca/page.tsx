import type { Metadata } from "next";
import { Suspense } from "react";
import { IngestSummary } from "@/components/IngestSummary";

export const metadata: Metadata = {
  title: "Acerca de",
};

const DATASET_URL =
  "https://datos.gob.es/es/catalogo/e05068001-precio-de-carburantes-en-las-gasolineras-espanolas";
const REPO_URL = "https://github.com/xianleonromero/spain-fuel-prices";

export default function AboutPage() {
  return (
    <article className="max-w-prose space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">Acerca de</h1>
      <p>
        Esta web muestra el precio de los carburantes en todas las gasolineras de España y cómo ha
        cambiado en las últimas semanas.
      </p>

      <h2 className="pt-2 text-xl font-semibold">De dónde salen los datos</h2>
      <p>
        Los publica el Ministerio para la Transición Ecológica y el Reto Demográfico como{" "}
        <a href={DATASET_URL} className="text-accent underline underline-offset-2 hover:text-accent-hover">
          datos abiertos
        </a>
          . La web los descarga cada media hora y solo guarda un precio nuevo cuando cambia.
      </p>
      <Suspense fallback={<p className="text-muted">Consultando la última descarga…</p>}>
        <IngestSummary />
      </Suspense>

      <h2 className="pt-2 text-xl font-semibold">Código</h2>
      <p>
        El código es abierto y está en{" "}
        <a href={REPO_URL} className="text-accent underline underline-offset-2 hover:text-accent-hover">
          GitHub
        </a>
        .
      </p>
    </article>
  );
}