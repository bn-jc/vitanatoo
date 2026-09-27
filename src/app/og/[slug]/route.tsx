import { ImageResponse } from "next/og";
import { DEMO_INVITATIONS, canonicalDemoSlug, getFirstName } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { formatDate } from "@/lib/date-utils";

const size = { width: 1200, height: 630 };

/**
 * Share image for a public demo (`/og/demo-mpingo`), used as its
 * og:image by src/app/[eventSlug]/page.tsx — so each demo shared on
 * WhatsApp shows its own couple, date, venue and template colors/layout
 * rather than one shared photo. Demos only: real invitations keep their
 * own share photo, and anything else 404s.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const inv = DEMO_INVITATIONS[canonicalDemoSlug(slug)];
  if (!inv) return new Response("Not found", { status: 404 });

  const t = getTemplate(inv.templateId || "vitana");
  const c = t.colors;
  const editorial = t.styles.layout === "editorial";
  const card = t.styles.layout === "card";
  const names = `${getFirstName(inv.groomName)} & ${getFirstName(inv.brideName)}`;
  const details = [formatDate(inv.eventDate), inv.location].filter(Boolean).join("  ·  ");
  const fg = editorial ? "#FFFFFF" : c.text;
  const accent = editorial ? "rgba(255,255,255,0.85)" : c.primary;
  const soft = editorial ? "rgba(255,255,255,0.8)" : c.muted;

  const content = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <div style={{ display: "flex", fontSize: 26, letterSpacing: 10, textTransform: "uppercase", color: accent, marginBottom: 28 }}>
        {inv.eventTitle || "Casamento"}
      </div>
      <div style={{ display: "flex", fontSize: names.length > 18 ? 88 : 108, fontWeight: 700, color: fg, lineHeight: 1.05, letterSpacing: -2 }}>
        {names}
      </div>
      <div style={{ display: "flex", width: 90, height: 3, background: accent, margin: "36px 0 30px" }} />
      <div style={{ display: "flex", fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: soft }}>
        {details}
      </div>
    </div>
  );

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
          position: "relative",
          background: editorial ? `linear-gradient(160deg, ${c.primary}, ${c.text})` : c.bg,
        }}
      >
        {card ? (
          <div style={{ display: "flex", background: c.card, border: `2px solid ${c.primary}55`, padding: 14, boxShadow: `0 30px 60px -20px ${c.text}55` }}>
            {/* A "double" border as two nested single ones — the renderer (satori) has no `double` style. */}
            <div style={{ display: "flex", border: `2px solid ${c.primary}90`, padding: 6 }}>
              <div style={{ display: "flex", border: `2px solid ${c.primary}90`, padding: "52px 86px" }}>{content}</div>
            </div>
          </div>
        ) : (
          content
        )}
        <div style={{ position: "absolute", bottom: 34, display: "flex", fontSize: 22, color: soft, letterSpacing: 2 }}>
          Vitana.rsvp · {t.name}
        </div>
      </div>
    ),
    { ...size }
  );
}
