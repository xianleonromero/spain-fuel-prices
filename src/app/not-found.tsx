import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

export default function NotFound() {
  return (
    <div className="max-w-prose space-y-4">
      <p className="text-sm font-medium text-muted">Error 404</p>
      <h1 className="text-3xl font-bold tracking-tight">Esta página no existe</h1>
      <p className="text-muted">Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <Link
        href="/"
        className="inline-block rounded-lg bg-accent px-4 py-2 font-medium text-page hover:bg-accent-hover"
      >
        Buscar gasolineras
      </Link>
    </div>
  );
}