import type { Metadata, Viewport } from "next";
import { AutoRefresh } from "@/components/AutoRefresh";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Social networks need full links to the preview image. On Vercel this is the production domain.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Gasolineras más baratas",
    template: "%s · Gasolineras más baratas",
  },
  description:
    "Encuentra la gasolinera más barata de tu municipio y mira cómo ha cambiado su precio.",
  openGraph: {
    siteName: "Gasolineras más baratas",
    locale: "es_ES",
    type: "website",
  },
};

// Colours the browser bar on mobile to match the header, in light and dark mode.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1917" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="content" className="mx-auto w-full max-w-page flex-1 px-4 py-8">
          {children}
        </main>
        <SiteFooter />
        <AutoRefresh />
      </body>
    </html>
  );
}