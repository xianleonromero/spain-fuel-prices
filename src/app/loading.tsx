export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-3">
      <p className="sr-only">Cargando resultados…</p>
      <div className="h-9 w-2/3 animate-pulse rounded-lg bg-line" />
      <div className="h-24 animate-pulse rounded-lg bg-line" />
      <div className="h-20 animate-pulse rounded-lg bg-line" />
      <div className="h-20 animate-pulse rounded-lg bg-line" />
    </div>
  );
}