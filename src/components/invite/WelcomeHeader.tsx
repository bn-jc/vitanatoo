"use client";
import React, { useEffect, useRef } from "react";
import { type Invitation, type InviteColors, type InviteFonts, type Guest } from "@/lib/invitations";
import { formatCoupleFirstNames, invitationNames } from "@/lib/couple-names";
import { type InviteLayout } from "@/lib/layouts";
import { parentRows } from "@/lib/parents";
import ParentName from "./ParentName";
import MagazineWelcome from "./magazine/MagazineWelcome";
import ThreadWelcome from "./thread/ThreadWelcome";
import CandlesWelcome from "./candles/CandlesWelcome";
import PanelsWelcome from "./panels/PanelsWelcome";
import PitchWelcome from "./pitch/PitchWelcome";
import TrailWelcome from "./trail/TrailWelcome";
import ClothWelcome from "./cloth/ClothWelcome";
import PlaqueWelcome from "./vinyl/PlaqueWelcome";
import BoxWelcome from "./toybox/BoxWelcome";
import { COVER_PHOTO_POSITION, coverPhotoPosition, galleryPhotoFocus, storyPhotoFocus } from "@/lib/cover-focus";
import { isBirthday, isHonoreeAge } from "@/lib/invitation-types";
import BirthdayAge from "./BirthdayAge";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import RegalPortrait, { regalHighlight } from "./RegalPortrait";

export interface WelcomeHeaderProps {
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
  /** Set once the guest has confirmed: takes them to where and when, which is what they came back for. */
  onSeeDetails?: () => void;
}

/**
 * The invitation's opening screen, right after the splash: the parents'
 * blessing, "Convidam-vos para o", the event title — laid out per the
 * invitation's layout (see src/lib/layouts.ts).
 */
export default function WelcomeHeader(props: WelcomeHeaderProps) {
  if (props.layout === "editorial") return <EditorialWelcome {...props} />;
  if (props.layout === "magazine") return <MagazineWelcome {...props} />;
  if (props.layout === "thread") return <ThreadWelcome {...props} />;
  if (props.layout === "candles" && isBirthday(props.inv)) return <CandlesWelcome {...props} />;
  if (props.layout === "panels" && isBirthday(props.inv)) return <PanelsWelcome {...props} />;
  if (props.layout === "trail" && isBirthday(props.inv)) return <TrailWelcome {...props} />;
  if (props.layout === "vinyl" && isBirthday(props.inv)) return <PlaqueWelcome {...props} />;
  if (props.layout === "cloth") return <ClothWelcome {...props} />;
  if (props.layout === "toybox" && isBirthday(props.inv)) return <BoxWelcome {...props} />;
  if (props.layout === "pitch" && isBirthday(props.inv)) return <PitchWelcome {...props} />;
  if (props.layout === "card") return <CardWelcome {...props} />;
  // Built around the birthday person's photo, so only a birthday has it.
  if (props.layout === "regal" && isBirthday(props.inv)) return <RegalWelcome {...props} />;
  return <ClassicWelcome {...props} />;
}

function ScrollButton({ color, onClick, label = "Ver os noivos" }: { color: string; onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        display: "flex",
        alignItems: "center",
        opacity: 0.5,
        background: "none",
        border: "none",
        cursor: "pointer",
        color,
        // The arrow keeps its place; the padding makes it easy to tap.
        padding: "2rem 13px 13px",
        margin: "auto 0 -13px"
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
    </button>
  );
}

/** Addressed like an envelope: a small "Para" label over the guest's name,
 * set large in the heading font so it reads as the invitation's addressee. */
export function GuestGreeting({ guest, c, f, onImage, onSeeDetails }: { guest?: Guest | null; c: InviteColors; f: InviteFonts; onImage?: boolean; onSeeDetails?: () => void }) {
  if (!guest) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", maxWidth: "100%" }}>
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "0.35rem",
      maxWidth: "100%",
      padding: "0.9rem 1.75rem",
      borderRadius: "1.25rem",
      background: onImage ? "rgba(255,255,255,0.16)" : `${c.primary}12`,
      border: onImage ? "1px solid rgba(255,255,255,0.35)" : `1px solid ${c.primary}35`,
      backdropFilter: onImage ? "blur(6px)" : undefined,
      boxSizing: "border-box",
    }}>
      <span style={{
        fontSize: "0.7rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.3em",
        color: onImage ? "rgba(255,255,255,0.82)" : c.muted,
      }}>
        Para
      </span>
      <span style={{
        fontFamily: `'${f.heading}', serif`,
        fontSize: "clamp(1.35rem, 5.5vw, 1.9rem)",
        fontWeight: 700,
        lineHeight: 1.2,
        color: onImage ? "#fff" : c.primary,
        textShadow: onImage ? "0 1px 12px rgba(0,0,0,0.35)" : undefined,
        overflowWrap: "anywhere",
      }}>
        {guest.name}
      </span>
    </div>
    {onSeeDetails && <ConfirmedLine color={onImage ? "#ffffff" : c.text} onClick={onSeeDetails} />}
    </div>
  );
}

/** For a guest who already confirmed, right under their name. */
export function ConfirmedLine({ color, onClick, align = "center" }: { color: string; onClick: () => void; align?: "center" | "left" }) {
  return (
    <button type="button" onClick={onClick} style={{ display: "inline-flex", alignItems: "center", justifyContent: align === "left" ? "flex-start" : "center", gap: "0.4rem", minHeight: 44, padding: align === "left" ? 0 : "0 0.75rem", background: "none", border: "none", color, fontFamily: "inherit", fontSize: "0.95rem", lineHeight: 1.4, textAlign: align, cursor: "pointer", touchAction: "manipulation" }}>
      <Check size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span>Presença confirmada · <span style={{ fontWeight: 700, whiteSpace: "nowrap", textDecoration: "underline", textUnderlineOffset: "3px" }}>Ver local e horas</span></span>
    </button>
  );
}

/** Parents grid: groom | bride columns (Mozambican convention), fathers row
 * first, then mothers; one centred column when only one family is named. */
export function ParentsBlessing({ inv, c, f, textColor, labelColor, marginBottom }: {
  inv: Invitation; c: InviteColors; f: InviteFonts; textColor: string; labelColor: string; marginBottom: string;
}) {
  const rows = parentRows(inv);
  return (
    <div style={{ marginBottom, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem", opacity: 0.95, width: "100%" }}>
      <p style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: labelColor, margin: "0 0 0.5rem 0", fontWeight: 700 }}>
        {inv.parentsText || "Com a bênção de Deus"}
      </p>
      <div className="parent-blessings-grid" style={{
        display: "grid",
        gridTemplateColumns: rows[0]?.length === 1 ? "1fr" : "1fr 1fr",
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
        {rows.flat().map((name, i) => <div key={i}><ParentName name={name} colors={c} /></div>)}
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

/**
 * With Invitation.compactOpening: only as tall as what it says, so the photos
 * follow on the same screen instead of after a mostly empty one. Each
 * layout's top padding still clears the buttons fixed there.
 */
const compactScreenStyle: React.CSSProperties = {
  ...screenStyle,
  minHeight: 0,
  justifyContent: "flex-start",
  gap: "1.75rem",
};

function ClassicWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onScrollNext, onSeeDetails }: WelcomeHeaderProps) {
  const names = inv.openingNames && !isBirthday(inv) ? coupleNames(inv) : "";
  // "Casamento" alone says little to someone who hears the page instead of seeing the photos under it.
  const unseenNames = names ? "" : `${inv.eventTitle?.trim() ? ", " : ""}${invitationNames(inv, "groom-first")}`;
  const compact = !!inv.compactOpening;
  return (
    <div style={compact ? { ...compactScreenStyle, padding: `${guest ? "4.5rem" : "5.5rem"} 1.5rem 0.5rem` } : screenStyle}>
      <GuestGreeting guest={guest} c={c} f={f} onSeeDetails={onSeeDetails} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", margin: compact ? 0 : "auto 0" }}>
        {hasParentsDisplay && <ParentsBlessing inv={inv} c={c} f={f} textColor={c.text} labelColor={c.primary} marginBottom={compact ? "1.75rem" : "3rem"} />}

        {welcomeText && (
          <p style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4em", color: c.muted, marginBottom: compact ? "0.5rem" : "2rem" }}>{welcomeText}</p>
        )}
        {inv.eventTitle && inv.eventTitle.trim() !== "" && (
          <>
            <h1 style={{ fontFamily: `'Alex Brush', 'Great Vibes', cursive`, fontSize: "clamp(3.8rem, 11vw, 6.5rem)", fontWeight: 400, lineHeight: 1.1, margin: compact ? "0 0 0.5rem" : "0.5rem 0 1rem", color: c.primary }}>{inv.eventTitle}{unseenNames && <span className="sr-only">{unseenNames}</span>}</h1>
            {hasParentsDisplay && (
              <p style={{ fontSize: "1.1rem", fontWeight: 600, fontStyle: "italic", color: c.muted, margin: compact ? "0 0 0.75rem" : "0.5rem 0 0", letterSpacing: "0.1em" }}>dos seus filhos</p>
            )}
          </>
        )}
        {names && <NamesAndDate names={names} inv={inv} c={c} f={f} formatDate={formatDate} />}
      </div>

      {!compact && <ScrollButton color={c.primary} onClick={onScrollNext} label={isBirthday(inv) ? "Ver o convite" : undefined} />}
    </div>
  );
}

/** Groom first (the Mozambican convention) unless the couple chose otherwise. */
function coupleNames(inv: Invitation): string {
  return formatCoupleFirstNames(inv);
}

function EditorialWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onScrollNext, onSeeDetails }: WelcomeHeaderProps) {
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
        <img
          ref={coverRef}
          className="invite-welcome-cover"
          src={cover}
          alt=""
          onError={hideBrokenCover}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: cover === inv.splashImage ? coverPhotoPosition(inv) : (cover === inv.storyImage ? storyPhotoFocus(inv) : cover === inv.galleryImages?.[0]?.url && galleryPhotoFocus(inv.galleryImages[0])) || COVER_PHOTO_POSITION, zIndex: 0 }}
        />
      )}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 35%, rgba(0,0,0,0.7) 100%)" }} />
      <div style={{ position: "absolute", top: "4rem", left: 0, right: 0, zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "2rem", padding: "0 1.5rem" }}>
        <GuestGreeting guest={guest} c={c} f={f} onImage onSeeDetails={onSeeDetails} />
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
        <ScrollButton color={white} onClick={onScrollNext} label={isBirthday(inv) ? "Ver o convite" : undefined} />
      </div>
    </div>
  );
}

/** Who, when and where, under the event's title: the opening screen says it all. */
function NamesAndDate({ names, inv, c, f, formatDate }: Pick<WelcomeHeaderProps, "inv" | "c" | "f" | "formatDate"> & { names: string }) {
  return (
    <>
      <p style={{ fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.6rem, 6vw, 2.2rem)", fontWeight: 600, lineHeight: 1.25, color: c.text, margin: "0.25rem 0 1.5rem", overflowWrap: "anywhere" }}>
        {names}
      </p>
      <div aria-hidden="true" style={{ width: 64, height: 1, background: `${c.primary}60`, marginBottom: "1.25rem" }} />
      <p style={{ fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.25em", color: c.muted, margin: 0, lineHeight: 1.9 }}>
        {formatDate(inv.eventDate || "")}
        {inv.location && <><br />{inv.location}</>}
      </p>
    </>
  );
}

function CardWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onScrollNext, onSeeDetails }: WelcomeHeaderProps) {
  const compact = !!inv.compactOpening;
  return (
    <div style={compact ? { ...compactScreenStyle, padding: `${guest ? "4.5rem" : "5.5rem"} 1rem 0.5rem` } : { ...screenStyle, justifyContent: "center", gap: "2rem", padding: "4rem 1rem 5rem" }}>
      <GuestGreeting guest={guest} c={c} f={f} onSeeDetails={onSeeDetails} />

      <div
        className="invite-welcome-card"
        style={{ width: "100%", maxWidth: 560, padding: "0 0.5rem", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center" }}
      >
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
        <NamesAndDate names={coupleNames(inv)} inv={inv} c={c} f={f} formatDate={formatDate} />
      </div>

      {!compact && <ScrollButton color={c.primary} onClick={onScrollNext} label={isBirthday(inv) ? "Ver o convite" : undefined} />}
    </div>
  );
}

/**
 * The "Princesa de Deus" opening: the birthday girl first and largest — her
 * photo in a gold arch under a crown — her name in script and her age.
 */
function RegalWelcome({ inv, c, f, guest, onScrollNext, onSeeDetails }: WelcomeHeaderProps) {
  const reduce = useReducedMotion();
  const title = inv.eventTitle?.trim() || (inv.honoreeName ?? "").trim().split(/\s+/)[0] || "";
  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay } });
  const ornament = (
    <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", gap: "0.7rem", color: c.primary }}>
      <span style={{ width: "clamp(28px, 10vw, 56px)", height: 1, background: `linear-gradient(to right, transparent, ${c.primary})` }} />
      <svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill="currentColor" /></svg>
      <span style={{ width: "clamp(28px, 10vw, 56px)", height: 1, background: `linear-gradient(to left, transparent, ${c.primary})` }} />
    </span>
  );
  return (
    <div style={{ ...screenStyle, justifyContent: "flex-start", gap: "1.6rem", padding: "2.5rem 1.5rem 5rem" }}>
      <RegalPortrait inv={inv} c={c} f={f} crown={false} sparkles={false} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", maxWidth: 520 }}>
        {title && (
          <motion.h1
            className="regal-name"
            {...rise(0.9)}
            style={{
              fontFamily: `'Alex Brush', 'Great Vibes', cursive`,
              fontSize: "clamp(4rem, 19vw, 6.8rem)",
              fontWeight: 400,
              lineHeight: 1.35,
              margin: "-0.15rem 0 0.4rem",
              color: c.primary,
              backgroundImage: `linear-gradient(180deg, ${regalHighlight(c)} 0%, ${c.primary} 55%, ${c.secondary} 130%)`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
              overflowWrap: "anywhere",
              paddingInline: "0.3em",
              paddingBlock: "0.1em 0.18em"
            }}
          >
            {title}
          </motion.h1>
        )}
        <motion.div {...rise(1.1)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem" }}>
          {/* The age badge has its own gold rules; the star line only stands in without an age. */}
          {isHonoreeAge(inv.honoreeAge) ? null : ornament}
          <BirthdayAge age={inv.honoreeAge} f={f} c={c} />
        </motion.div>
      </div>

      <GuestGreeting guest={guest} c={c} f={f} onSeeDetails={onSeeDetails} />

      <ScrollButton color={c.primary} onClick={onScrollNext} label="Ver o convite" />
    </div>
  );
}
