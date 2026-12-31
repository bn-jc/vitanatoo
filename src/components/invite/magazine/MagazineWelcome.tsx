"use client";
import React, { useEffect, useRef } from "react";
import { ConfirmedLine, type WelcomeHeaderProps } from "../WelcomeHeader";
import { parentRows } from "@/lib/parents";
import ParentName from "../ParentName";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { COVER_PHOTO_POSITION, coverPhotoPosition, galleryPhotoFocus, storyPhotoFocus } from "@/lib/cover-focus";

const SOFT = "rgba(255,255,255,0.86)";

/** The names stacked one per line, as large as the longer one fits. */
function nameLines(names: string): { lines: string[]; size: string } {
  const [first, second] = names.split(" & ");
  const lines = second ? [first, `& ${second}`] : [first];
  const longest = Math.max(...lines.map((l) => l.length), 1);
  return { lines, size: `min(${Math.min(25, 88 / (longest * 0.6)).toFixed(1)}vw, 8.5rem)` };
}

/**
 * The magazine layout's cover: the photo edge to edge, the names stacked as
 * large as they fit along the bottom left, clear of faces, over a ruled line
 * with the date and place.
 */
export default function MagazineWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const cover = inv.splashImage || inv.storyImage || inv.galleryImages?.[0]?.url || null;
  const position = cover === inv.splashImage
    ? coverPhotoPosition(inv)
    : (cover === inv.storyImage ? storyPhotoFocus(inv) : inv.galleryImages?.[0] && galleryPhotoFocus(inv.galleryImages[0])) || COVER_PHOTO_POSITION;
  // A broken cover leaves the gradient behind it, not a broken-image icon
  // (the effect catches one that failed before hydration).
  const coverRef = useRef<HTMLImageElement>(null);
  const hideBrokenCover = () => { if (coverRef.current) coverRef.current.style.display = "none"; };
  useEffect(() => {
    const img = coverRef.current;
    if (img && img.complete && img.naturalWidth === 0) img.style.display = "none";
  }, [cover]);

  const parents = parentRows(inv);
  const { lines, size } = nameLines(formatCoupleFirstNames(inv));
  const invitation = [welcomeText, inv.eventTitle?.trim()].filter(Boolean).join(" ");

  return (
    <div className="mag-bleed mag-cover" style={{ background: `linear-gradient(160deg, ${c.primary}, #1b1718)` }}>
      {cover && <img ref={coverRef} className="mag-cover-photo" src={cover} alt="" onError={hideBrokenCover} style={{ objectPosition: position }} />}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0.1) 52%, rgba(0,0,0,0.78) 100%)" }} />

      <div className="mag-cover-top">
        {guest && (
          <p style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.4rem, 6vw, 2rem)", lineHeight: 1.15, overflowWrap: "anywhere" }}>
            Para {guest.name}
          </p>
        )}
        {guest && onSeeDetails && <ConfirmedLine color="#ffffff" align="left" onClick={onSeeDetails} />}
        {hasParentsDisplay && (
          <div style={{ fontSize: "0.86rem", lineHeight: 1.5 }}>
            <p style={{ margin: "0 0 0.35rem", color: SOFT }}>{inv.parentsText || "Com a bênção de Deus"}</p>
            <div style={{ display: "grid", gridTemplateColumns: parents[0]?.length === 1 ? "1fr" : "1fr 1fr", gap: "0 1.25rem", fontWeight: 600, maxWidth: 480 }}>
              {parents.flat().map((name, i) => <div key={i}><ParentName name={name} colors={c} /></div>)}
            </div>
          </div>
        )}
      </div>

      <div style={{ position: "relative" }}>
        <h1 style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: size, fontWeight: 500, lineHeight: 0.94, letterSpacing: "-0.03em" }}>
          {lines.map((l) => <span key={l} style={{ display: "block", whiteSpace: "nowrap" }}>{l}</span>)}
        </h1>
        {invitation && <p style={{ margin: "1.1rem 0 0", fontSize: "1.05rem", lineHeight: 1.4 }}>{invitation}</p>}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0.2rem 1.5rem", marginTop: "1.1rem", paddingTop: "0.8rem", borderTop: "1px solid rgba(255,255,255,0.65)", fontSize: "0.95rem", fontWeight: 600 }}>
          <span>{formatDate(inv.eventDate || "")}</span>
          {inv.location && <span>{inv.location}</span>}
        </div>
      </div>
    </div>
  );
}
