import { ImageResponse } from "next/og";

// The preview shown when someone shares a link on WhatsApp, X, LinkedIn...
export const alt = "Gasolineras más baratas: precios de hoy e histórico de todas las gasolineras de España";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#fafaf9",
          color: "#1c1917",
          borderTop: "24px solid #0f766e",
        }}
      >
        <svg width="120" height="120" viewBox="0 0 32 32">
          <rect width="32" height="32" rx="7" fill="#0f766e" />
          <path d="M8 9a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15h1v2H7v-2h1z" fill="#fff" />
          <rect x="10" y="9" width="7" height="5" rx="1" fill="#0f766e" />
          <path
            d="M19 12h2a1.5 1.5 0 0 1 1.5 1.5V20a1.5 1.5 0 0 0 3 0v-7.5L23 10"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div style={{ marginTop: 48, fontSize: 80, letterSpacing: -2 }}>
          Gasolineras más baratas
        </div>
        <div style={{ marginTop: 16, fontSize: 36, color: "#57534e" }}>
          Precios de hoy e histórico de todas las gasolineras de España
        </div>
      </div>
    ),
    size,
  );
}