export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando la gasolinera…</p>
      <div className="h-9 w-1/2 animate-pulse rounded-lg bg-line" />
      <div className="h-5 w-2/3 animate-pulse rounded-lg bg-line" />
      <div className="h-20 animate-pulse rounded-lg bg-line" />
      <div className="h-56 max-w-xl animate-pulse rounded-lg bg-line" />
    </div>
  );
}