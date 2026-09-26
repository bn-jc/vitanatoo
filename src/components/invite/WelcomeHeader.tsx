"use client";
import React, { useEffect, useRef } from "react";
import { type Invitation, type InviteColors, type InviteFonts, type Guest, getFirstName } from "@/lib/invitations";
import { type InviteLayout } from "@/lib/layouts";
import ParentName from "./ParentName";

interface WelcomeHeaderProps {
  inv: Invitation;
  layout: InviteLayout;
  c: InviteColors;
  f: InviteFonts;
  guest?: Guest | null;
  hasParentsDisplay: boolean;
  /** inv.welcomeText, already trimmed; empty hides it. */
  welcomeText: string;
  formatDate: (dateStr: string) => string;
  onScrollNext: () => void;
}

/**
 * The invitation's opening screen, right after the splash: the parents'
 * blessing, "Convidam-vos para o", the event title — laid out per the
 * invitation's layout (see src/lib/layouts.ts).
 */
export default function WelcomeHeader(props: WelcomeHeaderProps) {
  if (props.layout === "editorial") return <EditorialWelcome {...props} />;
  if (props.layout === "card") return <CardWelcome {...props} />;
  return <ClassicWelcome {...props} />;
}

function ScrollButton({ color, onClick }: { color: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Ver os noivos"
      style={{
        display: "flex",
        alignItems: "center",
        opacity: 0.5,
        background: "none",
        border: "none",
        cursor: "pointer",
        color,
        padding: 0,
        marginTop: "auto",
        paddingTop: "2rem"
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
    </button>
  );
}

function GuestGreeting({ guest, c, onImage }: { guest?: Guest | null; c: InviteColors; onImage?: boolean }) {
  if (!guest) return null;
  return (
    <div style={{
      display: "inline-block",
      padding: "0.5rem 1.5rem",
      borderRadius: "999px",
      background: onImage ? "rgba(255,255,255,0.16)" : `${c.primary}15`,
      border: onImage ? "1px solid rgba(255,255,255,0.35)" : `1px solid ${c.primary}30`,
      color: onImage ? "#fff" : c.primary,
      backdropFilter: onImage ? "blur(6px)" : undefined,
      fontWeight: 700,
      fontSize: "0.9rem"
    }}>
      Olá, {guest.name}!
    </div>
  );
}

/** Parents grid: groom | bride columns (Mozambican convention), fathers row
 * first, then mothers. */
function ParentsBlessing({ inv, c, f, textColor, labelColor, marginBottom }: {
  inv: Invitation; c: InviteColors; f: InviteFonts; textColor: string; labelColor: string; marginBottom: string;
}) {
  return (
    <div style={{ marginBottom, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem", opacity: 0.95, width: "100%" }}>
      <p style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: labelColor, margin: "0 0 0.5rem 0", fontWeight: 700 }}>
        {inv.parentsText || "Com a bênção de Deus"}
      </p>
      <div className="parent-blessings-grid" style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.5rem 1.5rem",
        width: "100%",
        maxWidth: "560px",
        margin: "0 auto",
        color: textColor,
        fontFamily: `'${f.heading}', serif`,
        fontSize: "clamp(0.82rem, 3.2vw, 1.1rem)",
        fontWeight: 600,
        lineHeight: 1.35,
        textAlign: "center",
      }}>
        {(inv.groomFather || inv.brideFather) && (
          <>
            <div><ParentName name={inv.groomFather} colors={c} /></div>
            <div><ParentName name={inv.brideFather} colors={c} /></div>
          </>
        )}
        <div><ParentName name={inv.groomMother} colors={c} /></div>
        <div><ParentName name={inv.brideMother} colors={c} /></div>
      </div>
    </div>
  );
}

const screenStyle: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "4rem 1.5rem 6rem",
  boxSizing: "border-box",
  position: "relative",
  width: "100%",
  textAlign: "center"
};

function ClassicWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, onScrollNext }: WelcomeHeaderProps) {
  return (
    <div style={screenStyle}>
      <GuestGreeting guest={guest} c={c} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", margin: "auto 0" }}>
        {hasParentsDisplay && <ParentsBlessing inv={inv} c={c} f={f} textColor={c.text} labelColor={c.primary} marginBottom="3rem" />}

        {welcomeText && (
          <p style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4em", color: c.muted, marginBottom: "2rem" }}>{welcomeText}</p>
        )}
        {inv.eventTitle && inv.eventTitle.trim() !== "" && (
          <>
            <h1 style={{ fontFamily: `'Alex Brush', 'Great Vibes', cursive`, fontSize: "clamp(3.8rem, 11vw, 6.5rem)", fontWeight: 400, lineHeight: 1.1, margin: "0.5rem 0 1rem", color: c.primary }}>{inv.eventTitle}</h1>
            {hasParentsDisplay && (
              <p style={{ fontSize: "1.1rem", fontWeight: 600, fontStyle: "italic", color: c.muted, marginTop: "0.5rem", letterSpacing: "0.1em" }}>dos seus filhos</p>
            )}
          </>
        )}
      </div>

      <ScrollButton color={c.primary} onClick={onScrollNext} />
    </div>
  );
}

/** Groom first, per the Mozambican convention used across the invite. */
function coupleNames(inv: Invitation): string {
  return `${getFirstName(inv.groomName)} & ${getFirstName(inv.brideName)}`;
}

function EditorialWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onScrollNext }: WelcomeHeaderProps) {
  const cover = inv.splashImage || inv.storyImage || inv.galleryImages?.[0]?.url || null;
  // A broken cover falls back to the gradient behind it, not a broken-image
  // icon. onError covers failures after hydration; the effect catches an
  // image that already failed while the server-rendered HTML was loading.
  const coverRef = useRef<HTMLImageElement>(null);
  const hideBrokenCover = () => { if (coverRef.current) coverRef.current.style.display = "none"; };
  useEffect(() => {
    const img = coverRef.current;
    if (img && img.complete && img.naturalWidth === 0) img.style.display = "none";
  }, [cover]);
  const white = "#FFFFFF";
  const soft = "rgba(255,255,255,0.82)";

  return (
    <div
      className="invite-welcome-editorial"
      style={{
        ...screenStyle,
        // Full-bleed: break out of <main>'s max-width without touching the
        // `margin: 0 auto !important` invite.css puts on its children.
        width: "100vw",
        maxWidth: "none",
        left: "50%",
        transform: "translateX(-50%)",
        justifyContent: "flex-end",
        padding: "4rem 1.5rem 5rem",
        color: white,
        overflow: "hidden",
        background: `linear-gradient(160deg, ${c.primary}, ${c.text})`,
      }}
    >
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element -- a remote, per-couple URL, like every other invite image
        <img
          ref={coverRef}
          className="invite-welcome-cover"
          src={cover}
          alt=""
          onError={hideBrokenCover}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 0 }}
        />
      )}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 35%, rgba(0,0,0,0.7) 100%)" }} />
      <div style={{ position: "absolute", top: "4rem", left: 0, right: 0, zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "2rem", padding: "0 1.5rem" }}>
        <GuestGreeting guest={guest} c={c} onImage />
        {hasParentsDisplay && <ParentsBlessing inv={inv} c={c} f={f} textColor={white} labelColor={soft} marginBottom="0" />}
      </div>

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%", maxWidth: 720 }}>
        {(welcomeText || inv.eventTitle) && (
          <p style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4em", color: soft, margin: "0 0 1.25rem" }}>
            {[welcomeText, inv.eventTitle?.trim()].filter(Boolean).join(" ")}
          </p>
        )}
        <h1 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "clamp(3rem, 12vw, 6.5rem)", fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.02em", margin: 0, color: white, textShadow: "0 2px 24px rgba(0,0,0,0.35)" }}>
          {coupleNames(inv)}
        </h1>
        <div style={{ width: 56, height: 1, background: soft, margin: "1.75rem 0 1.25rem" }} />
        <p style={{ fontSize: "0.78rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.3em", color: soft, margin: 0, lineHeight: 1.9 }}>
          {formatDate(inv.eventDate || "")}
          {inv.location && <><br />{inv.location}</>}
        </p>
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        <ScrollButton color={white} onClick={onScrollNext} />
      </div>
    </div>
  );
}

function CardWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onScrollNext }: WelcomeHeaderProps) {
  const corner = (pos: React.CSSProperties) => (
    <span aria-hidden="true" style={{ position: "absolute", color: c.primary, fontSize: "0.9rem", lineHeight: 1, ...pos }}>✦</span>
  );

  return (
    <div style={{ ...screenStyle, justifyContent: "center", gap: "2rem", padding: "4rem 1rem 5rem" }}>
      <GuestGreeting guest={guest} c={c} />

      <div
        className="invite-welcome-card"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 560,
          background: c.card,
          border: `1px solid ${c.primary}40`,
          borderRadius: 4,
          padding: "0.6rem",
          boxShadow: `0 30px 60px -24px ${c.text}40, 0 2px 6px ${c.text}14`,
          boxSizing: "border-box",
        }}
      >
        <div style={{ position: "relative", border: `3px double ${c.primary}70`, padding: "3rem 1.5rem 2.5rem", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {corner({ top: "0.6rem", left: "0.7rem" })}
          {corner({ top: "0.6rem", right: "0.7rem" })}
          {corner({ bottom: "0.6rem", left: "0.7rem" })}
          {corner({ bottom: "0.6rem", right: "0.7rem" })}

          {hasParentsDisplay && <ParentsBlessing inv={inv} c={c} f={f} textColor={c.text} labelColor={c.primary} marginBottom="2rem" />}

          {welcomeText && (
            <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.35em", color: c.muted, margin: "0 0 0.75rem" }}>{welcomeText}</p>
          )}
          {inv.eventTitle && inv.eventTitle.trim() !== "" && (
            <h1 style={{ fontFamily: `'Alex Brush', 'Great Vibes', cursive`, fontSize: "clamp(3.2rem, 10vw, 4.8rem)", fontWeight: 400, lineHeight: 1.1, margin: "0 0 0.25rem", color: c.primary }}>{inv.eventTitle}</h1>
          )}
          {hasParentsDisplay && (
            <p style={{ fontSize: "0.95rem", fontStyle: "italic", color: c.muted, margin: "0 0 1.25rem", letterSpacing: "0.08em" }}>dos seus filhos</p>
          )}
          <p style={{ fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.6rem, 6vw, 2.2rem)", fontWeight: 600, color: c.text, margin: "0.25rem 0 1.5rem" }}>
            {coupleNames(inv)}
          </p>
          <div aria-hidden="true" style={{ width: 64, height: 1, background: `${c.primary}60`, marginBottom: "1.25rem" }} />
          <p style={{ fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.25em", color: c.muted, margin: 0, lineHeight: 1.9 }}>
            {formatDate(inv.eventDate || "")}
            {inv.location && <><br />{inv.location}</>}
          </p>
        </div>
      </div>

      <ScrollButton color={c.primary} onClick={onScrollNext} />
    </div>
  );
}
