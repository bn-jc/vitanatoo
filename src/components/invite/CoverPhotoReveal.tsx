"use client";
import { useEffect, useRef, useState } from "react";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { formatCoupleFirstNames } from "@/lib/couple-names";

/** How long the photo stays before fading into the invitation. */
const HOLD_MS = 4000;
const FADE_MS = 700;

interface CoverPhotoRevealProps {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  theme: "light" | "dark";
  formatDate: (dateStr: string) => string;
  /** Called once the photo has faded away. */
  onDone: () => void;
}

/**
 * The cover photo, sharp and full-screen, between the cover and the
 * invitation (Invitation.splashReveal, off by default): the envelope, clean
 * and seal covers only show it blurred. Cropped at the couple's focus point,
 * with a slow zoom (none for reduced motion) and their names; it fades into
 * the invitation on its own, or straight away on a tap or key.
 */
export default function CoverPhotoReveal({ inv, c, f, theme, formatDate, onDone }: CoverPhotoRevealProps) {
  const [leaving, setLeaving] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // The parent passes a new onDone on every render; keep the latest without
  // restarting the timers.
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });

  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true });
    const hold = setTimeout(() => setLeaving(true), HOLD_MS);
    return () => clearTimeout(hold);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const fade = setTimeout(() => doneRef.current(), FADE_MS);
    return () => clearTimeout(fade);
  }, [leaving]);

  const date = inv.eventDate ? formatDate(inv.eventDate) : "";

  return (
    <div
      data-testid="cover-photo-reveal"
      onClick={() => setLeaving(true)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        overflow: "hidden",
        // The cover's own background, so nothing flashes before the photo.
        background: theme === "dark" ? "#121212" : "#fdfbf7",
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-in-out`,
        cursor: "pointer",
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes cover-reveal-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes cover-reveal-zoom { from { transform: scale(1.06); } to { transform: scale(1); } }
        @keyframes cover-reveal-text { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        /* Quick to appear, slow to settle. */
        .cover-reveal-photo { animation: cover-reveal-fade 800ms ease-out both, cover-reveal-zoom ${HOLD_MS + FADE_MS}ms ease-out both; }
        .cover-reveal-text { animation: cover-reveal-text 900ms ease-out 400ms both; }
        @media (prefers-reduced-motion: reduce) {
          .cover-reveal-photo { animation: cover-reveal-fade 600ms ease-out both; }
          .cover-reveal-text { animation: none; }
        }
      ` }} />
      <img
        className="cover-reveal-photo"
        src={inv.splashImage}
        alt=""
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", maxWidth: "none", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }}
      />
      {/* Darkens only the bottom, where the names sit, so the photo stays clear. */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.65) 100%)" }} />
      <div
        className="cover-reveal-text"
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "0 1.5rem calc(2.5rem + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.6rem", textAlign: "center", color: "#ffffff" }}
      >
        <div style={{ fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.8rem, min(7vw, 7vh), 3rem)", lineHeight: 1.15, textShadow: "0 2px 12px rgba(0,0,0,0.5)", overflowWrap: "anywhere" }}>
          {/* In the same order as the cover just seen: the envelope has
              always named the bride first (see couple-names.ts). */}
          {formatCoupleFirstNames(inv, (inv.splashStyle || "envelope") === "envelope" ? "bride-first" : "groom-first")}
        </div>
        {date && (
          <div style={{ fontFamily: `'${f.body}', sans-serif`, fontSize: "0.8rem", letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.9, textShadow: "0 1px 6px rgba(0,0,0,0.5)" }}>
            {date}
          </div>
        )}
        <button
          ref={buttonRef}
          type="button"
          onClick={(e) => { e.stopPropagation(); setLeaving(true); }}
          style={{ marginTop: "0.6rem", padding: "0.55rem 1.4rem", borderRadius: 999, border: "1px solid rgba(255,255,255,0.6)", background: "rgba(0,0,0,0.25)", color: "#ffffff", fontFamily: `'${f.body}', sans-serif`, fontSize: "0.75rem", letterSpacing: "0.16em", textTransform: "uppercase", cursor: "pointer", backdropFilter: "blur(4px)", outlineColor: c.primary }}
        >
          Continuar
        </button>
      </div>
    </div>
  );
}
