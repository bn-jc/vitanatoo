"use client";
import React from "react";
import { Heart, Calendar, MapPin } from "lucide-react";
import { type Invitation } from "@/lib/invitations";
import { type Template } from "@/lib/templates";

interface InviteHeroProps {
  inv: Invitation;
  tmpl: Template;
  s: {
    photoShape: string;
    layout: string;
    borderStyle: string;
  };
  c: any;
  f: any;
  formatDate: (dateStr: string) => string;
  scrollToNext: () => void;
}

export default function InviteHero({
  inv,
  tmpl,
  s,
  c,
  f,
  formatDate,
  scrollToNext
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

  const getImgStyle = () => {
    const shape = inv.photoShape || s.photoShape;
    if (shape === "diamond") {
      return { width: "140%", height: "140%", objectFit: "cover", transform: "rotate(-45deg) scale(1.2)" };
    }
    return { width: "100%", height: "100%", objectFit: "cover" };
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
        padding: "4rem 1.5rem 6rem",
        boxSizing: "border-box",
        position: "relative",
        width: "100%",
        margin: 0
      }}
    >
      {/* Couple Photos */}
      <div className="couple-row" style={{ gap: s.photoShape === "diamond" ? "3rem" : "1.5rem" }}>
        <div className="couple-photo-item">
          <div
            className={getPhotoStyleClass()}
            style={{ ...getPhotoStyle(), border: getBorder(), boxShadow: s.photoShape === "polaroid" ? "none" : undefined }}
          >
            <img src={inv.brideImage || undefined} style={getImgStyle() as any} alt="" />
          </div>
          <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary }}>
            {inv.brideName}
          </div>
        </div>

        <div className="couple-heart" style={{ background: c.bg, border: `1px solid ${c.primary}40` }}>
          <Heart fill={c.primary} color={c.primary} size={24} className="anim-float" />
        </div>

        <div className="couple-photo-item">
          <div
            className={getPhotoStyleClass()}
            style={{ ...getPhotoStyle(), border: getBorder(), boxShadow: s.photoShape === "polaroid" ? "none" : undefined }}
          >
            <img src={inv.groomImage || undefined} style={getImgStyle() as any} alt="" />
          </div>
          <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary }}>
            {inv.groomName}
          </div>
        </div>
      </div>

      {/* Intro Text */}
      <div style={{ maxWidth: 450, textAlign: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", color: c.muted, fontSize: "1.1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: "center" }}>
            <Calendar size={20} color={c.primary} /> <span>{formatDate(inv.eventDate || "")}</span>
          </div>
          {inv.location && (
            <div
              onClick={() =>
                window.open(
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.location!)}`,
                  "_blank"
                )
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                justifyContent: "center",
                color: c.muted,
                cursor: "pointer",
                transition: "color 0.2s"
              }}
              onMouseEnter={e => (e.currentTarget.style.color = c.primary)}
              onMouseLeave={e => (e.currentTarget.style.color = c.muted)}
            >
              <MapPin size={18} color={c.primary} />{" "}
              <span style={{ textDecoration: "underline", textDecorationStyle: "dotted", textUnderlineOffset: "4px" }}>
                {inv.location}
              </span>
            </div>
          )}
          <p style={{ lineHeight: 1.8, fontStyle: "italic" }}>
            &ldquo;
            {inv.message ||
              "A nossa jornada juntos está prestes a começar um novo capítulo, e a vossa presença tornará este momento inesquecível."}
            &rdquo;
          </p>
        </div>
      </div>

      <button
        onClick={scrollToNext}
        style={{
          position: "absolute",
          bottom: "2.5rem",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.25rem",
          opacity: 0.6,
          background: "none",
          border: "none",
          cursor: "pointer",
          color: c.muted,
          fontFamily: "inherit",
          padding: 0
        }}
      >
        <span style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.muted, fontWeight: 700 }}>
          Ver mais detalhes
        </span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ marginTop: "0.25rem", color: c.primary, animation: "float 2s infinite" }}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
    </div>
  );
}
