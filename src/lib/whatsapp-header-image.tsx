import type { CSSProperties } from "react";
import { ImageResponse } from "next/og";
import type { Invitation } from "@/lib/invitations";
import { buildInviteImageData } from "@/lib/invite-image";
import { buildRsvpCardData, resolveRsvpCardStyle, type RsvpCardData } from "@/lib/rsvp-card";
import { headingFamily, loadCardFonts, loadCardPhoto } from "@/lib/rsvp-card-render";
import { guestPath } from "@/lib/customer-handle";

/**
 * The image at the top of the WhatsApp templates that have one
 * (src/lib/whatsapp-templates.ts), drawn per guest: the invitation and the
 * confirmation reply. WhatsApp shows a template's header image at about
 * 1.91:1, so the portrait card (src/lib/rsvp-card-render.tsx) would lose
 * its top and bottom; this is the same card laid out wide: the couple photo
 * on the left, the guest, names, date and programme beside it, in the
 * card's own colours and fonts. The portrait card and image invite are
 * unchanged and still used everywhere else.
 */

function bareLink(siteUrl: string, inv: Pick<Invitation, "slug" | "ownerHandle">, guestSlug: string | null | undefined): string {
  const host = siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return guestSlug && inv.slug ? `${host}${guestPath(inv, guestSlug)}` : host;
}

/** The invitation's header: the guest's image invite, laid out wide. */
export async function renderInviteHeader(
  inv: Invitation,
  guest: { name: string; count: number; attendingCount?: number | null; slug?: string | null },
  options: { siteUrl: string; table?: { name: string; capacity: number; seated: number } | null },
): Promise<Buffer> {
  // Always the card's look: the seal style has no wide layout.
  const data = buildInviteImageData(inv, guest, { ...options, style: "card" });
  if (data.style !== "card") throw new Error("unreachable");
  return renderWhatsAppBanner(data.card, { ...data.invite, linkLabel: "Confirme em" });
}

/** The confirmation reply's header: the confirmation card, laid out wide. */
export async function renderConfirmationHeader(
  inv: Invitation,
  guest: { name: string; slug?: string | null },
  peopleComing: number,
  siteUrl: string,
): Promise<Buffer> {
  const count = Math.max(1, peopleComing);
  const card = buildRsvpCardData(inv, { name: guest.name, count }, resolveRsvpCardStyle(inv.rsvpCardStyle));
  return renderWhatsAppBanner(card, {
    pill: `Presença confirmada · ${count} ${count === 1 ? "pessoa" : "pessoas"}`,
    details: "",
    link: bareLink(siteUrl, inv, guest.slug),
    linkLabel: "Convite em",
  });
}

export const BANNER_SIZE = { width: 1200, height: 628 };

export interface BannerExtras {
  /** e.g. "Convite pessoal", "Presença confirmada · 2 pessoas". */
  pill: string;
  /** e.g. "Mesa Citrino · Confirme até 14 de novembro de 2026"; may be empty. */
  details: string;
  /** The guest's link, without "https://". */
  link: string;
  /** Before the link: "Confirme em" / "Convite em". */
  linkLabel: string;
}

const flex: CSSProperties = { display: "flex" };
const column: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };
const SANS = "Outfit";
const SERIF = "Playfair Display";

export async function renderWhatsAppBanner(data: RsvpCardData, extras: BannerExtras): Promise<Buffer> {
  const [fonts, photo] = await Promise.all([
    loadCardFonts(),
    data.photoUrl ? loadCardPhoto(data.photoUrl) : Promise.resolve(null),
  ]);
  const response = new ImageResponse(<Banner data={data} photo={photo} extras={extras} />, { ...BANNER_SIZE, fonts });
  return Buffer.from(await response.arrayBuffer());
}

function guestNameSize(name: string): number {
  if (name.length > 40) return 30;
  if (name.length > 26) return 36;
  return 44;
}

function coupleSize(names: string): number {
  if (names.length > 44) return 24;
  if (names.length > 34) return 28;
  return 32;
}

function Banner({ data, photo, extras }: { data: RsvpCardData; photo: string | null; extras: BannerExtras }) {
  const c = data.colors;
  const heading = headingFamily(data.headingFont);
  return (
    <div style={{ ...flex, width: "100%", height: "100%", background: c.bg, padding: 34 }}>
      {photo && <Photo src={photo} position={data.photoPosition} shape={data.photoShape} ring={data.borderStyle !== "none"} color={c.primary} />}
      <div style={{ ...column, flex: 1, justifyContent: "center", paddingLeft: photo ? 36 : 0 }}>
        <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 15, letterSpacing: 6, color: c.muted }}>PARA</div>
        <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: guestNameSize(data.guestName), color: c.primary, marginTop: 2, textAlign: "center" }}>
          {data.guestName}
        </div>
        <div style={{ ...flex, fontFamily: "Alex Brush", fontSize: 62, color: c.primary, marginTop: 4, lineHeight: 1.1 }}>
          {data.eventTitle || "Casamento"}
        </div>
        <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: coupleSize(data.coupleNames), color: c.text, marginTop: 4, textAlign: "center" }}>
          {data.coupleNames}
        </div>
        <div style={{ ...flex, marginTop: 14, padding: "6px 22px", borderRadius: 30, border: `2px solid ${c.primary}`, background: `${c.primary}1F`, fontFamily: SANS, fontWeight: 600, fontSize: 14, letterSpacing: 4, color: c.primary }}>
          {extras.pill.toUpperCase()}
        </div>
        {data.dateText && (
          <div style={{ ...flex, marginTop: 12, fontFamily: SANS, fontWeight: 600, fontSize: 17, letterSpacing: 4, color: c.muted }}>
            {data.dateText.toUpperCase()}
          </div>
        )}
        <Programme data={data} />
        <div style={{ ...flex, width: "86%", height: 1, background: `${c.primary}55`, marginTop: 14, marginBottom: 10 }} />
        {extras.details && (
          <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 17, color: c.muted }}>{extras.details}</div>
        )}
        {extras.link && (
          <div style={{ ...flex, alignItems: "center", marginTop: 6 }}>
            <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 12, letterSpacing: 4, color: c.primary, marginRight: 10 }}>{extras.linkLabel.toUpperCase()}</div>
            <div style={{ ...flex, fontFamily: SANS, fontSize: 15, color: c.text }}>{extras.link}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function Programme({ data }: { data: RsvpCardData }) {
  const c = data.colors;
  const p = data.programme;
  if (p.kind === "venue") {
    return p.venue
      ? <div style={{ ...flex, marginTop: 10, fontFamily: SERIF, fontStyle: "italic", fontSize: 18, color: c.muted }}>{p.venue}</div>
      : null;
  }
  if (p.kind === "summary") {
    return <div style={{ ...flex, marginTop: 10, fontFamily: SERIF, fontStyle: "italic", fontSize: 17, color: c.muted }}>Programa completo no convite</div>;
  }
  const items = p.items.slice(0, 4);
  return (
    <div style={{ ...flex, marginTop: 12, width: "100%", justifyContent: "center" }}>
      {items.map((item, i) => (
        <div key={i} style={{ ...column, flex: 1, padding: "0 8px", borderLeft: i === 0 ? "none" : `1px solid ${c.primary}55` }}>
          {item.time && <div style={{ ...flex, fontFamily: SERIF, fontWeight: 700, fontSize: 26, color: c.primary }}>{item.time}</div>}
          {item.title && <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 12, letterSpacing: 3, color: c.text, textAlign: "center" }}>{item.title.toUpperCase()}</div>}
          {item.location && <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 14, color: c.muted, textAlign: "center", marginTop: 2 }}>{item.location}</div>}
        </div>
      ))}
    </div>
  );
}

function Photo({ src, position, shape, ring, color }: { src: string; position: string; shape: RsvpCardData["photoShape"]; ring: boolean; color: string }) {
  // The banner's padding leaves 560px; the ring takes 22 of them.
  const height = ring ? 538 : 560;
  const circle = shape === "circle";
  const width = circle ? 380 : 360;
  const size = circle ? { width, height: width } : { width, height };
  const radius = circle ? 9999 : shape === "arch" ? "180px 180px 18px 18px" : 24;
  const outerRadius = circle ? 9999 : shape === "arch" ? "190px 190px 26px 26px" : 32;
  const img = <img alt="" src={src} width={size.width} height={size.height} style={{ objectFit: "cover", objectPosition: position, borderRadius: radius }} />;
  return (
    <div style={{ ...flex, alignItems: "center", justifyContent: "center", height: "100%" }}>
      {ring ? <div style={{ ...flex, padding: 8, border: `3px solid ${color}`, borderRadius: outerRadius }}>{img}</div> : img}
    </div>
  );
}
