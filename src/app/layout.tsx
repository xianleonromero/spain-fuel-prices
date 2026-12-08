import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gasolineras más baratas",
  description: "Precios de carburantes en España con histórico.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}