"use client";
import React from "react";
import { Heart, Calendar, MapPin } from "lucide-react";
import { type Invitation, type InviteColors, type InviteFonts, type Guest } from "@/lib/invitations";
import { type Template } from "@/lib/templates";
import CalendarDate from "./CalendarDate";
import VerseLine from "./VerseLine";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "./SmallPhoto";

interface InviteHeroProps {
  inv: Invitation;
  tmpl: Template;
  s: {
    photoShape: string;
    borderStyle: string;
  };
  c: InviteColors;
  f: InviteFonts;
  formatDate: (dateStr: string) => string;
  scrollToNext: () => void;
  guest?: Guest | null;
}

export default function InviteHero({
  inv,
  tmpl,
  s,
  c,
  f,
  formatDate,
  scrollToNext,
  guest
}: InviteHeroProps) {
  const getPhotoStyleClass = () => {
    const shape = inv.photoShape || tmpl.styles.photoShape;
    return `couple-photo-img shape-${shape || "default"}`;
  };

  const getPhotoStyle = () => {
    const shape = inv.photoShape || tmpl.styles.photoShape;
    const base: React.CSSProperties = {};
    if (!shape) {
      base.borderRadius = "2rem";
    }
    return base;
  };

  // Detect if a given image URL is still one of the system placeholder images.
  // This lets us correctly distinguish between users who kept the default names
  // but uploaded their own photos, vs. users who still have the default placeholders.
  const isPlaceholderImage = (url?: string | null) => {
    if (!url) return true;
    return (
      url.includes("wXyVYouDE_KN_V_OCE3cW") ||
      url.includes("Gs-_ljlz6uhIdGjf2pPeB") ||
      url.includes("demo-bride") ||
      url.includes("demo-groom") ||
      url.includes("photo-1549417229-aa67d3263c09") ||
      url.includes("photo-1550005814-239401968846")
    );
  };

  const isDefaultNames = inv.brideName === "Noiva" && inv.groomName === "Noivo";
  // isContainFit: only true when shape is "original" OR when names are still default
  // AND the images are also the system placeholders. This prevents stacking/contain
  // for users who uploaded real photos but haven't changed their placeholder names yet.
  const hasPlaceholderImages = isPlaceholderImage(inv.brideImage) && isPlaceholderImage(inv.groomImage);
  const isContainFit = s.photoShape === "original" || (isDefaultNames && hasPlaceholderImages);

  /** `focus`: the photo's own focus point (Settings > O Casal); without one,
   * centre 25% (see photoPosition). Not for the uncropped ("contain") look, where it would
   * only shift the photo inside its frame. */
  const getImgStyle = (focus?: string | null): React.CSSProperties => {
    const shape = inv.photoShape || s.photoShape;
    const objectPosition = photoPosition(focus);
    if (shape === "diamond") {
      return { width: "140%", height: "140%", objectFit: "cover", objectPosition, transform: "rotate(-45deg) scale(1.2)" };
    }
    if (shape === "original" || (isDefaultNames && isPlaceholderImage(inv.brideImage) && isPlaceholderImage(inv.groomImage))) {
      return { width: "100%", height: "100%", objectFit: "contain" };
    }
    return { width: "100%", height: "100%", objectFit: "cover", objectPosition };
  };

  const getBorder = () => {
    if (s.borderStyle === "thin") return `1px solid ${c.primary}40`;
    if (s.borderStyle === "ornate") return `4px double ${c.primary}60`;
    return "none";
  };

  return (
    <div
      id="hero"
      className="invite-hero"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        boxSizing: "border-box",
        position: "relative",
        width: "100%",
        margin: 0
      }}
    >
      {/* Couple Photos — groom on the left, bride on the right (Mozambican convention) */}
      <div className={`couple-row couple-row-${s.photoShape || "default"} ${s.photoShape === "original" ? "couple-row-stacked" : ""}`}>
        <div className="couple-photo-item">
          <div className="couple-photo-frame" style={{ filter: isContainFit || s.photoShape === "polaroid" ? "none" : undefined }}>
            <div
              className={getPhotoStyleClass()}
              style={{
                ...getPhotoStyle(),
                border: isContainFit || s.photoShape === "heart" ? "none" : getBorder(),
                boxShadow: isContainFit ? "none" : undefined,
                background: isContainFit ? "transparent" : undefined
              }}
            >
              <SmallPhoto src={inv.groomImage} style={getImgStyle(inv.groomFocus)} alt="" />
            </div>
          </div>
          {!isDefaultNames && (
            <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary }}>
              {inv.groomName}
            </div>
          )}
        </div>

        <div className="couple-heart" style={{ background: c.bg, border: `1px solid ${c.primary}40` }}>
          <Heart fill={c.primary} color={c.primary} size={24} className="anim-float" />
        </div>

        <div className="couple-photo-item">
          <div className="couple-photo-frame" style={{ filter: isContainFit || s.photoShape === "polaroid" ? "none" : undefined }}>
            <div
              className={getPhotoStyleClass()}
              style={{
                ...getPhotoStyle(),
                border: isContainFit || s.photoShape === "heart" ? "none" : getBorder(),
                boxShadow: isContainFit ? "none" : undefined,
                background: isContainFit ? "transparent" : undefined
              }}
            >
              <SmallPhoto src={inv.brideImage} style={getImgStyle(inv.brideFocus)} alt="" />
            </div>
          </div>
          {!isDefaultNames && (
            <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary }}>
              {inv.brideName}
            </div>
          )}
        </div>
      </div>

      {/* Intro Text */}
      <div style={{ maxWidth: 450, textAlign: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", color: c.muted, fontSize: "1.1rem" }}>
          {inv.dateStyle === "calendar" && inv.eventDate ? (
            <CalendarDate date={inv.eventDate} c={c} f={f} />
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: "center" }}>
              <Calendar size={20} color={c.primary} /> <span>{formatDate(inv.eventDate || "")}</span>
            </div>
          )}
          {inv.location && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.location!)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="invite-hero-loc-btn"
              style={{
                "--inv-primary": c.primary,
                "--inv-text-muted": c.muted,
              } as React.CSSProperties}
            >
              <MapPin size={18} color={c.primary} />{" "}
              <span style={{ textDecoration: "underline", textDecorationStyle: "dotted", textUnderlineOffset: "4px" }}>
                {inv.location}
              </span>
            </a>
          )}
          <VerseLine text={inv.verseText} reference={inv.verseRef} c={c} f={f} />
          <p style={{ lineHeight: 1.8, fontStyle: "italic" }}>
            &ldquo;
            {(guest?.message && guest.message.trim() !== "") ? guest.message : (inv.message ||
              "A nossa jornada juntos está prestes a começar um novo capítulo, e a vossa presença tornará este momento inesquecível.")}
            &rdquo;
          </p>
        </div>
      </div>

      <button
        onClick={scrollToNext}
        aria-label="Ver mais detalhes"
        style={{
          display: "flex",
          alignItems: "center",
          opacity: 0.5,
          background: "none",
          border: "none",
          cursor: "pointer",
          color: c.primary,
          padding: 0,
          marginTop: "auto",
          paddingTop: "2rem"
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animation: "float 2s infinite" }}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
    </div>
  );
}
