import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Vitana.rsvp — Convites digitais de casamento e aniversário";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #1a1625 0%, #2d1b2e 50%, #1a1625 100%)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background:
              "radial-gradient(circle at 25% 25%, rgba(240,70,120,0.35), transparent 55%), radial-gradient(circle at 75% 75%, rgba(160,80,220,0.35), transparent 55%)",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            marginBottom: 36,
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 84,
              height: 84,
              borderRadius: 24,
              background: "linear-gradient(135deg, #f0466e, #a050e0)",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 20px 50px rgba(240,70,110,0.45)",
            }}
          >
            <svg width="44" height="44" viewBox="0 0 24 24" fill="white">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <span
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "white",
              letterSpacing: "-0.02em",
            }}
          >
            Vitana.rsvp
          </span>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 34,
            color: "rgba(255,255,255,0.88)",
            fontWeight: 500,
            zIndex: 1,
          }}
        >
          Convites digitais de casamento e aniversário
        </div>
      </div>
    ),
    { ...size }
  );
}
