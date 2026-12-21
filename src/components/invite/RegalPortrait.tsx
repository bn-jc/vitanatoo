"use client";
import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { type Invitation, type InviteColors, type InviteFonts } from "@/lib/invitations";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { honoreeName } from "@/lib/invitation-types";
import SmallPhoto from "./SmallPhoto";
import { FOUR_POINT_STAR_PATH } from "./four-point-star";

/** Sparkles around the frame: [left %, top %, size px, delay s]. */
const SPARKLES: [number, number, number, number][] = [
  [-6, 22, 16, 0], [104, 14, 22, 0.8], [-9, 62, 12, 1.6], [106, 58, 15, 0.4], [14, -2, 12, 1.2], [90, 100, 14, 2]
];

/** The gold's bright top stop: pale gold on a dark page, the palette's own gold on a light one (pale gold would vanish there). */
export function regalHighlight(c: InviteColors): string {
  const m = /^#?([0-9a-f]{6})$/i.exec((c.bg || "").trim());
  if (!m) return "#FFF0BF";
  const n = parseInt(m[1], 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.5 ? "#FFF0BF" : c.primary;
}

/** A #rrggbb colour darkened by `amount` (0 to 1); anything else comes back as it is. */
function deepen(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * (1 - amount)).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/**
 * The arch's outer ring. By default the gold turns through the second colour
 * (orchid, sapphire, rose...); with `allGold` (Invitation.regalGoldFrame) it
 * stays one metal: highlight, gold, a deeper gold where the light falls away,
 * gold again, like the crown above it.
 */
export function regalFrameGradient(c: InviteColors, allGold = false): string {
  const light = regalHighlight(c);
  const turn = allGold ? deepen(c.primary, 0.38) : `${c.secondary}aa`;
  return `linear-gradient(145deg, ${light}, ${c.primary} 38%, ${turn} 62%, ${c.primary})`;
}

/** The name's gold gradient, with a solid-colour fallback where background-clip:text is missing. */
export const REGAL_NAME_CSS = ".regal-crown-compact { width: clamp(64px, 11vh, 88px); } @supports (height: 1dvh) { .regal-crown-compact { width: clamp(64px, 11dvh, 88px); } } @supports not ((-webkit-background-clip: text) or (background-clip: text)) { .regal-name { -webkit-text-fill-color: currentColor !important; } }";

/** A four-point star, drawn (not a text glyph). */
function Star({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} style={{ display: "block" }}>
      <path d={FOUR_POINT_STAR_PATH} fill="currentColor" />
    </svg>
  );
}

function Crown({ color, light, compact }: { color: string; light: string; compact?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg aria-hidden="true" viewBox="0 0 120 72" className={compact ? "regal-crown-compact" : undefined} style={{ display: "block", overflow: "visible", width: compact ? undefined : "clamp(76px, 22vw, 104px)", height: "auto", filter: `drop-shadow(0 6px 14px ${color}66)` }}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset=".5" stopColor={color} />
          <stop offset="1" stopColor={light} />
        </linearGradient>
      </defs>
      <path d="M10 58 L16 22 L38 42 L60 10 L82 42 L104 22 L110 58 Z" fill={`url(#${id}g)`} />
      <rect x="10" y="58" width="100" height="9" rx="3" fill={`url(#${id}g)`} />
      <circle cx="16" cy="19" r="5" fill={light} />
      <circle cx="60" cy="7" r="6" fill={light} />
      <circle cx="104" cy="19" r="5" fill={light} />
      <circle cx="60" cy="62.5" r="2.6" fill="#ffffff" fillOpacity=".85" />
      <circle cx="36" cy="62.5" r="2" fill="#ffffff" fillOpacity=".6" />
      <circle cx="84" cy="62.5" r="2" fill="#ffffff" fillOpacity=".6" />
    </svg>
  );
}

/**
 * The "Princesa de Deus" birthday's centrepiece: the birthday girl's photo
 * (the cover photo) in a tall arch with a double gold frame, a crown above it
 * and a soft glow behind. Without a photo yet, her initial takes its place.
 */
export default function RegalPortrait({ inv, c, f, width = "min(74vw, 320px)", compact = false, crown = true, sparkles = true }: {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  /** The frame's width (a CSS length); the arch's top radius is half of it. */
  width?: string;
  /** Drawn smaller on the cover, where a short screen can't scroll far: a smaller crown, no photo-less initial this large. */
  compact?: boolean;
  /** The crown over the arch; the opening screen leaves it to the cover. */
  crown?: boolean;
  /** The twinkling stars round the frame. */
  sparkles?: boolean;
}) {
  const reduce = useReducedMotion();
  const name = honoreeName(inv);
  const photo = inv.splashImage;
  const light = regalHighlight(c);
  // Half the frame's width: the arch's top radius, so it is a true semicircle.
  const r = `calc(${width} / 2)`;
  return (
    <div style={{ ["--r" as string]: r, position: "relative", width, display: "flex", flexDirection: "column", alignItems: "center" } as React.CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: REGAL_NAME_CSS + " @keyframes regal-twinkle { 0%, 100% { opacity: .15; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } } @media (prefers-reduced-motion: reduce) { .regal-sparkle { animation: none !important; opacity: .7 !important; } }" }} />
      {/* The glow behind her. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "58%", width: "150%", aspectRatio: "1", transform: "translate(-50%, -50%)", background: `radial-gradient(circle, ${c.primary}38 0%, ${c.secondary}26 36%, transparent 66%)`, pointerEvents: "none" }} />

      {crown && (
        <motion.div initial={reduce ? false : { opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.25 }} style={{ position: "relative", zIndex: 2, marginBottom: "-0.55rem" }}>
          <Crown color={c.primary} light={light} compact={compact} />
        </motion.div>
      )}

      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
        style={{ position: "relative", width: "100%" }}
      >
        {/* Outer gold ring */}
        <div style={{ padding: 6, borderRadius: "var(--r) var(--r) 22px 22px", background: regalFrameGradient(c, !!inv.regalGoldFrame), boxShadow: `0 28px 60px -22px ${c.primary}80, 0 0 0 1px ${c.primary}55` }}>
          {/* A thin gap of page colour, then the photo */}
          <div style={{ padding: 5, borderRadius: "calc(var(--r) - 6px) calc(var(--r) - 6px) 16px 16px", background: c.bg }}>
            <div style={{ position: "relative", aspectRatio: "3 / 4", overflow: "hidden", borderRadius: "calc(var(--r) - 11px) calc(var(--r) - 11px) 12px 12px", background: c.card }}>
              {photo ? (
                <SmallPhoto src={photo} alt={`Foto de ${name}`} sizes="320px" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: inv.splashFocus ? coverPhotoPosition(inv) : "center 30%" }} />
              ) : (
                <div aria-hidden="true" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: `radial-gradient(circle at 50% 38%, ${c.primary}30, ${c.card} 70%)`, color: c.primary }}>
                  <div style={{ opacity: 0.85 }}><Crown color={c.primary} light={light} /></div>
                </div>
              )}
              {/* A little shade at the foot so the frame sits softly. */}
              <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${c.bg}55 0%, transparent 28%)`, pointerEvents: "none" }} />
            </div>
          </div>
        </div>

        {sparkles && SPARKLES.map(([x, y, size, delay], i) => (
          <span
            key={i}
            aria-hidden="true"
            className="regal-sparkle"
            style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, color: i % 2 ? light : c.primary, fontSize: size, lineHeight: 1, animation: `regal-twinkle 3.2s ease-in-out ${delay}s infinite`, pointerEvents: "none" }}
          >
            <Star size={size} />
          </span>
        ))}
      </motion.div>
    </div>
  );
}
