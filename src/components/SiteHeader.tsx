import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-semibold tracking-tight">
          Gasolineras más baratas
        </Link>
        <nav aria-label="Principal">
          <Link href="/acerca" className="text-muted hover:text-ink">
            Acerca de
          </Link>
        </nav>
      </div>
    </header>
  );
}