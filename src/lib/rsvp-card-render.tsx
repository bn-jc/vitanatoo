import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { CSSProperties, ReactNode } from "react";
import { ImageResponse } from "next/og";
import type { ProgramItem } from "@/lib/invitations";
import { splitMemorial, type CardPhotoShape, type RsvpCardData } from "@/lib/rsvp-card";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";

/**
 * Draws the RSVP confirmation card (src/lib/rsvp-card.ts) as a 1080×1350
 * PNG — the portrait size WhatsApp shows full-width — with next/og, the same
 * renderer as the demo share images (src/app/og/[slug]/route.tsx).
 *
 * next/og (satori) only understands flexbox and a subset of CSS: every
 * element with more than one child needs `display: flex`, and shapes are
 * borderRadius / transform / clipPath rather than the invite's CSS classes.
 */

export const CARD_SIZE = { width: 1080, height: 1350 };

const FONT_FILES = [
  { name: "Playfair Display", file: "PlayfairDisplay-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Playfair Display", file: "PlayfairDisplay-Bold-latin.woff", weight: 700, style: "normal" },
  { name: "Playfair Display", file: "PlayfairDisplay-Italic-latin.woff", weight: 400, style: "italic" },
  { name: "Bodoni Moda", file: "BodoniModa-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Bodoni Moda", file: "BodoniModa-Bold-latin.woff", weight: 700, style: "normal" },
  { name: "Bodoni Moda", file: "BodoniModa-Italic-latin.woff", weight: 400, style: "italic" },
  { name: "Sofia Sans Extra Condensed", file: "SofiaSansExtraCondensed-ExtraBold-latin.woff", weight: 700, style: "normal" },
  { name: "Rammetto One", file: "RammettoOne-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Young Serif", file: "YoungSerif-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Righteous", file: "Righteous-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Shrikhand", file: "Shrikhand-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Dela Gothic One", file: "DelaGothicOne-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Outfit", file: "Outfit-Regular-latin.woff", weight: 400, style: "normal" },
  { name: "Outfit", file: "Outfit-SemiBold-latin.woff", weight: 600, style: "normal" },
  { name: "Alex Brush", file: "AlexBrush-Regular-latin.woff", weight: 400, style: "normal" },
] as const;

type LoadedFont = { name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" | "italic" };

/** Bundled in public/fonts (OFL, licences alongside) rather than fetched:
 * a couple's instance may have no outbound internet, and the Dockerfile
 * copies public/ into the image. Loaded once per process; shared with the
 * image invite (src/lib/invite-image-render.tsx). */
let fonts: Promise<LoadedFont[]> | null = null;
export function loadCardFonts(): Promise<LoadedFont[]> {
  fonts ??= Promise.all(
    FONT_FILES.map(async (f) => ({
      name: f.name,
      weight: f.weight,
      style: f.style,
      data: await readFile(join(process.cwd(), "public/fonts", f.file)),
    }))
  ).catch((error) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const PHOTO_CACHE_SIZE = 12;
/** The same couple photo goes on every guest's card, so keep the last few
 * downloads in memory (keyed by URL; a new upload gets a new URL). */
const photoCache = new Map<string, Promise<string | null>>();

/** Downloads the photo and returns it as a data URI, or null when it can't be
 * used — next/og only decodes JPEG and PNG (uploads are saved as JPEG by
 * useImageUpload), and a card without a photo beats no card. */
export function loadCardPhoto(url: string): Promise<string | null> {
  const cached = photoCache.get(url);
  if (cached) return cached;
  const pending = fetchPhoto(url);
  photoCache.set(url, pending);
  if (photoCache.size > PHOTO_CACHE_SIZE) photoCache.delete(photoCache.keys().next().value!);
  pending.then((data) => { if (!data) photoCache.delete(url); });
  return pending;
}

async function fetchPhoto(url: string): Promise<string | null> {
  try {
    const absolute = url.startsWith("/") ? `${getSiteUrl()}${url}` : url;
    if (!/^https?:\/\//i.test(absolute)) throw new Error("not an http(s) URL");
    const res = await fetch(absolute, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = await readCapped(res, MAX_PHOTO_BYTES);
    const mime = bytes[0] === 0xff && bytes[1] === 0xd8 ? "image/jpeg"
      : bytes[0] === 0x89 && bytes[1] === 0x50 ? "image/png"
      : null;
    if (!mime) throw new Error("not a JPEG or PNG");
    return `data:${mime};base64,${bytes.toString("base64")}`;
  } catch (error) {
    logError("RSVP Card", `Couldn't load the couple photo (${url}): ${error}`);
    return null;
  }
}

/** Reads the body, giving up as soon as it passes `max` bytes (checked
 * against Content-Length first when the server sends one) rather than
 * buffering an oversized download whole before looking at its size. */
async function readCapped(res: Response, max: number): Promise<Buffer> {
  const declared = Number(res.headers.get("content-length"));
  if (declared > max) {
    await res.body?.cancel();
    throw new Error(`too large (${declared} bytes)`);
  }
  if (!res.body) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      throw new Error(`too large (over ${max} bytes)`);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/** Renders the card to PNG bytes. Throws if rendering fails; callers fall
 * back to the text-only message. */
export function renderRsvpCard(data: RsvpCardData): Promise<Buffer> {
  return renderCard(data);
}

/**
 * What the image invite (src/lib/invite-image.ts) changes on this same card:
 * the "Presença confirmada" pill becomes the invite's own, and its address
 * to confirm (plus table/deadline) goes under the programme. Everything else
 * — photo, frame, names, colours, fonts, layout — is the card's, so the two
 * images look alike. Without it, the card draws exactly as it always has.
 */
export interface InviteCardExtras {
  /** e.g. "Convite · válido para 3 pessoas". */
  pill: string;
  /** e.g. "Mesa Alegria · Confirme até 15 de setembro de 2027"; may be empty. */
  details: string;
  /** Where to confirm, without the "https://". */
  link: string;
}

/** The confirmation card's drawing, optionally as the image invite. */
export async function renderCard(data: RsvpCardData, invite?: InviteCardExtras): Promise<Buffer> {
  const [loadedFonts, photo] = await Promise.all([
    loadCardFonts(),
    data.photoUrl ? loadCardPhoto(data.photoUrl) : Promise.resolve(null),
  ]);
  const element = data.style === "photo" && photo
    ? <PhotoCard data={data} photo={photo} invite={invite} />
    : <FramedCard data={data} photo={photo} invite={invite} />;
  const response = new ImageResponse(element, { ...CARD_SIZE, fonts: loadedFonts });
  return Buffer.from(await response.arrayBuffer());
}

// ── Layout ────────────────────────────────────────────────────────────────

const flex: CSSProperties = { display: "flex" };
const column: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };
const SANS = "Outfit";
const SERIF = "Playfair Display";

export interface Palette {
  /** Guest name, title, accents. */
  accent: string;
  /** Parents, programme titles. */
  text: string;
  /** Labels, "dos seus filhos", places. */
  soft: string;
  /** The "Presença confirmada" pill. */
  pillBg: string;
  /** Check mark on the accent circle. */
  onAccent: string;
}

export function headingFamily(font: string): string {
  return ["Outfit", "Bodoni Moda", "Dela Gothic One", "Shrikhand", "Rammetto One", "Young Serif", "Righteous", "Sofia Sans Extra Condensed"].includes(font) ? font : SERIF;
}

/** Shrinks long guest names so "Augusto Condela e esposa e filhos" still fits. */
function guestNameSize(name: string): number {
  if (name.length > 40) return 40;
  if (name.length > 28) return 46;
  return 56;
}

function pluralPeople(count: number): string {
  return `${count} ${count === 1 ? "pessoa" : "pessoas"}`;
}

function FramedCard({ data, photo, invite }: { data: RsvpCardData; photo: string | null; invite?: InviteCardExtras }) {
  const c = data.colors;
  const palette: Palette = { accent: c.primary, text: c.text, soft: c.muted, pillBg: `${c.primary}1F`, onAccent: c.bg };
  const busy = data.programme.kind === "columns" || data.programme.kind === "rows";
  // Smaller photo when the programme or the parents need the room.
  // (The invite's address under the programme takes a little more.)
  const scale = (busy ? 0.74 : 0.9) + (data.parentRows.length === 0 ? 0.12 : 0) - (invite ? 0.1 : 0);
  return (
    <div style={{ ...column, width: "100%", height: "100%", justifyContent: "space-between", background: c.bg, padding: "64px 60px 64px" }}>
      <GuestHeader data={data} nameColor={c.primary} labelColor={c.muted} />
      {photo && <FramedPhoto src={photo} position={data.photoPosition} shape={data.photoShape} borderStyle={data.borderStyle} color={c.primary} scale={scale} />}
      <Invitation data={data} palette={palette} />
      <Confirmation data={data} palette={palette} invite={invite} />
    </div>
  );
}

function PhotoCard({ data, photo, invite }: { data: RsvpCardData; photo: string; invite?: InviteCardExtras }) {
  const { width, height } = CARD_SIZE;
  // Light text over a darkened photo; a dark primary (e.g. emerald) would
  // disappear there, so swap it for white.
  const accent = luminance(data.colors.primary) > 0.3 ? data.colors.primary : "#FFFFFF";
  const palette: Palette = { accent, text: "#FFFFFF", soft: "rgba(255,255,255,0.82)", pillBg: "rgba(0,0,0,0.35)", onAccent: "#1A1A1A" };
  return (
    <div style={{ ...column, width: "100%", height: "100%", position: "relative", justifyContent: "space-between", padding: "64px 60px 60px", background: "#000" }}>
      <img alt="" src={photo} width={width} height={height} style={{ position: "absolute", top: 0, left: 0, objectFit: "cover", objectPosition: data.photoPosition }} />
      <div style={{ ...flex, position: "absolute", top: 0, left: 0, width, height, background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.08) 25%, rgba(0,0,0,0.2) 42%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0.92) 100%)" }} />
      <GuestHeader data={data} nameColor="#FFFFFF" labelColor="rgba(255,255,255,0.82)" />
      <div style={{ ...column }}>
        <Invitation data={data} palette={palette} />
        <div style={{ ...flex, marginTop: 30 }}>
          <Confirmation data={data} palette={palette} invite={invite} />
        </div>
      </div>
    </div>
  );
}

function GuestHeader({ data, nameColor, labelColor }: { data: RsvpCardData; nameColor: string; labelColor: string }) {
  return (
    <div style={{ ...column, maxWidth: 960 }}>
      <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 12, color: labelColor }}>PARA</div>
      <div style={{ ...flex, fontFamily: headingFamily(data.headingFont), fontWeight: 700, fontSize: guestNameSize(data.guestName), lineHeight: 1.15, color: nameColor, marginTop: 6, textAlign: "center", justifyContent: "center" }}>
        {data.guestName}
      </div>
    </div>
  );
}

/** The invitation's opening: parents, "Convidam-vos ao", the event, the
 * names. Also the keepsake PDF's cover (src/lib/keepsake-render.tsx). */
export function Invitation({ data, palette }: { data: RsvpCardData; palette: Palette }) {
  const heading = headingFamily(data.headingFont);
  return (
    <div style={{ ...column, maxWidth: 960 }}>
      {data.parentRows.length > 0 && (
        <div style={{ ...column, marginBottom: 26 }}>
          <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 21, letterSpacing: 6, color: palette.accent }}>{data.parentsText.toUpperCase()}</div>
          {data.parentRows.map((row, i) => (
            <div key={i} style={{ ...flex, marginTop: i === 0 ? 16 : 6, fontFamily: heading, fontSize: 29, color: palette.text }}>
              {row.map((name, side) => <ParentCell key={side} name={name} palette={palette} />)}
            </div>
          ))}
        </div>
      )}
      {data.welcomeText && (
        <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 21, letterSpacing: 10, color: palette.soft, marginBottom: 6 }}>
          {/* Non-breaking: next/og drops plain spaces between letter-spaced words. */}
          {data.welcomeText.toUpperCase().replace(/ /g, "\u00a0")}
        </div>
      )}
      {data.eventTitle && (
        <div style={{ ...flex, fontFamily: "Alex Brush", fontSize: data.eventTitle.length > 14 ? 88 : 112, lineHeight: 1.1, color: palette.accent }}>{data.eventTitle}</div>
      )}
      {data.showChildrenLine && (
        <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 28, color: palette.soft }}>dos seus filhos</div>
      )}
      {data.coupleNames && (
        <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: 36, color: palette.text, marginTop: 6, textAlign: "center" }}>{data.coupleNames}</div>
      )}
    </div>
  );
}

/** Groom-side or bride-side parent, with "(em memória)" set small and muted. */
function ParentCell({ name, palette }: { name: string; palette: Palette }) {
  const { name: main, memorial } = splitMemorial(name);
  return (
    <div style={{ ...flex, width: 430, justifyContent: "center", alignItems: "baseline" }}>
      <span>{main}</span>
      {memorial && <span style={{ fontStyle: "italic", fontSize: 18, color: palette.soft, marginLeft: 10 }}>{memorial}</span>}
    </div>
  );
}

function Confirmation({ data, palette, invite }: { data: RsvpCardData; palette: Palette; invite?: InviteCardExtras }) {
  const p = data.programme;
  return (
    <div style={{ ...column, maxWidth: 960 }}>
      <div style={{ ...flex, alignItems: "center", gap: 14, padding: "13px 32px", borderRadius: 999, background: palette.pillBg, border: `2px solid ${palette.accent}` }}>
        <div style={{ ...flex, width: 34, height: 34, borderRadius: 999, background: palette.accent, alignItems: "center", justifyContent: "center" }}>
          {invite ? (
            // An envelope: it's the invitation, not yet a confirmation.
            <svg width="20" height="20" viewBox="0 0 24 24">
              <rect x="3" y="5.5" width="18" height="13" rx="2" stroke={palette.onAccent} strokeWidth="2.6" fill="none" />
              <path d="M4 7l8 6 8-6" stroke={palette.onAccent} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path d="M4 12.5l5 5L20 6.5" stroke={palette.onAccent} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
        <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 5, color: palette.accent }}>
          {invite ? invite.pill.toUpperCase() : `PRESENÇA CONFIRMADA · ${pluralPeople(data.count).toUpperCase()}`}
        </span>
      </div>
      {p.kind === "venue" ? (
        <div style={{ ...flex, marginTop: 20, fontFamily: SANS, fontSize: 24, letterSpacing: 4, color: palette.soft, textAlign: "center" }}>
          {[data.dateText, p.venue].filter(Boolean).join(" · ").toUpperCase()}
        </div>
      ) : (
        <div style={{ ...column, marginTop: 20 }}>
          {data.dateText && <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 4, color: palette.soft }}>{data.dateText.toUpperCase()}</div>}
          {p.kind === "columns" && <ProgrammeColumns items={p.items} palette={palette} />}
          {p.kind === "rows" && <ProgrammeRows items={p.items} palette={palette} />}
          {p.kind === "summary" && <div style={{ ...flex, marginTop: 10, fontFamily: SERIF, fontStyle: "italic", fontSize: 26, color: palette.soft }}>Programa completo no convite</div>}
        </div>
      )}
      {invite && <InviteFooter invite={invite} palette={palette} />}
    </div>
  );
}

/** The image invite's last lines: table/deadline, then where to confirm. */
function InviteFooter({ invite, palette }: { invite: InviteCardExtras; palette: Palette }) {
  return (
    <div style={{ ...column, marginTop: 22, paddingTop: 16, borderTop: `1.5px solid ${palette.accent}55`, maxWidth: 960 }}>
      {invite.details && (
        <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 24, color: palette.soft, textAlign: "center" }}>{invite.details}</div>
      )}
      <div style={{ ...flex, marginTop: invite.details ? 8 : 0, alignItems: "baseline", gap: 12 }}>
        <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 18, letterSpacing: 4, color: palette.accent }}>CONFIRME EM</span>
        <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: invite.link.length > 52 ? 19 : 22, color: palette.text }}>{invite.link}</span>
      </div>
    </div>
  );
}

function ProgrammeColumns({ items, palette }: { items: ProgramItem[]; palette: Palette }) {
  const width = items.length === 2 ? 400 : 300;
  return (
    <div style={{ ...flex, marginTop: 16 }}>
      {items.map((item, i) => (
        <div key={item.id || i} style={{ ...column, width, padding: "0 14px", borderLeft: i ? `1.5px solid ${palette.accent}55` : "none" }}>
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 38, lineHeight: 1.1, color: palette.accent }}>{item.time}</span>
          <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 19, letterSpacing: 4, color: palette.text, marginTop: 6, textAlign: "center" }}>{item.title.toUpperCase()}</span>
          {item.location && <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 21, color: palette.soft, marginTop: 4, textAlign: "center" }}>{item.location}</span>}
        </div>
      ))}
    </div>
  );
}

function ProgrammeRows({ items, palette }: { items: ProgramItem[]; palette: Palette }) {
  return (
    <div style={{ ...flex, flexDirection: "column", marginTop: 12, gap: 6 }}>
      {items.map((item, i) => (
        <div key={item.id || i} style={{ ...flex, alignItems: "baseline", gap: 16 }}>
          <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 23, color: palette.accent, width: 78 }}>{item.time}</span>
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 25, color: palette.text }}>{item.title}</span>
          {item.location && <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, color: palette.soft }}>{`· ${item.location}`}</span>}
        </div>
      ))}
    </div>
  );
}

// ── Photo shapes (mirror src/app/[eventSlug]/invite.css's .shape-*) ─────────

const HEART_PATH = "M50 92 C20 70 2 52 2 30 C2 14 14 4 28 4 C38 4 46 10 50 18 C54 10 62 4 72 4 C86 4 98 14 98 30 C98 52 80 70 50 92Z";
/** The heart outline scaled from its 100-unit box to `size` px, as a CSS
 * clip-path (next/og can't clip an <img> with an SVG clipPath element). */
function heartClip(size: number): string {
  return `path('${HEART_PATH.replace(/-?\d+(\.\d+)?/g, (n) => String(+n * size / 100))}')`;
}

/** The couple photo cut to the invitation's photo shape, outlined per its
 * border style: none, thin (one ring) or ornate (two rings). Shared with the
 * keepsake PDF (src/lib/keepsake-render.tsx). */
export function FramedPhoto({ src, position, shape, borderStyle, color, scale }: {
  src: string; position: string; shape: CardPhotoShape; borderStyle: "none" | "thin" | "ornate"; color: string; scale: number;
}) {
  const s = (n: number) => Math.round(n * scale);
  const img = (w: number, h: number, style: CSSProperties = {}) => (
    <img alt="" src={src} width={w} height={h} style={{ objectFit: "cover", objectPosition: position, ...style }} />
  );
  const ring = (child: ReactNode, radius: string | number) => {
    if (borderStyle === "none") return child;
    const inner = <div style={{ ...flex, padding: 8, border: `3px solid ${color}`, borderRadius: radius }}>{child}</div>;
    return borderStyle === "ornate"
      ? <div style={{ ...flex, padding: 5, border: `1.5px solid ${color}`, borderRadius: radius }}>{inner}</div>
      : inner;
  };

  switch (shape) {
    case "circle":
      return ring(img(s(440), s(440), { borderRadius: 9999 }), 9999);
    case "square":
      return ring(img(s(440), s(440), { borderRadius: 22 }), 30);
    case "squircle":
      return ring(img(s(440), s(440), { borderRadius: s(150) }), s(160));
    case "polaroid":
      return (
        <div style={{ ...flex, padding: "16px 16px 56px", background: "#FFFFFF", boxShadow: "0 14px 36px rgba(0,0,0,0.18)", transform: "rotate(-2deg)", marginBottom: 12 }}>
          {img(s(360), s(390))}
        </div>
      );
    case "diamond": {
      const side = s(340);
      return (
        <div style={{ ...flex, width: Math.round(side * 1.45), height: Math.round(side * 1.45), alignItems: "center", justifyContent: "center" }}>
          <div style={{ ...flex, width: side, height: side, overflow: "hidden", borderRadius: 24, border: borderStyle === "none" ? "none" : `3px solid ${color}`, transform: "rotate(45deg)" }}>
            <img alt="" src={src} width={side * 1.45} height={side * 1.45} style={{ objectFit: "cover", objectPosition: position, transform: "rotate(-45deg)", marginLeft: -side * 0.225, marginTop: -side * 0.225 }} />
          </div>
        </div>
      );
    }
    case "heart": {
      const size = s(480);
      const inset = borderStyle === "none" ? 0 : 6;
      return (
        <div style={{ ...flex, width: size, height: size * 0.96, position: "relative" }}>
          {borderStyle !== "none" && (
            <div style={{ ...flex, position: "absolute", top: 0, left: 0, width: size, height: size * 0.96, background: color, clipPath: heartClip(size) }} />
          )}
          <img alt="" src={src} width={size - inset * 2} height={size * 0.96 - inset * 2} style={{ position: "absolute", top: inset, left: inset, objectFit: "cover", objectPosition: position, clipPath: heartClip(size - inset * 2) }} />
        </div>
      );
    }
    case "original":
      return ring(img(s(400), s(520), { borderRadius: 20 }), 28);
    case "arch":
    default:
      return ring(img(s(380), s(480), { borderRadius: `${s(190)}px ${s(190)}px 8px 8px` }), `${s(198)}px ${s(198)}px 14px 14px`);
  }
}

/** Relative luminance (0 = black, 1 = white) of a #rgb / #rrggbb colour. */
function luminance(hex: string): number {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return 1;
  const full = m[1].length === 3 ? m[1].split("").map((ch) => ch + ch).join("") : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
