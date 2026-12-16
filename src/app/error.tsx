"use client";

// Shown when a page fails while loading, for example if the database doesn't answer.
// The header and footer stay, because the root layout is outside this boundary.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="max-w-prose space-y-4">
      {/* The page's own title couldn't load either, so the error sets one. */}
      <title>Error · Gasolineras más baratas</title>
      <h1 className="text-3xl font-bold tracking-tight">No se han podido cargar los datos</h1>
      <p className="text-muted">Suele ser un fallo momentáneo. Prueba otra vez en unos segundos.</p>
      <button
        type="button"
        onClick={retry}
        className="rounded-lg bg-accent px-4 py-2 font-medium text-page hover:bg-accent-hover"
      >
        Reintentar
      </button>
    </div>
  );
}