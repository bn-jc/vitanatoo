"use client";
import React from "react";
import type { GalleryImage, InviteColors } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { boldColour } from "../bold";
import { EARTH } from "./Safari";

/** The photos taped into an explorer's notebook (galleryLayout "fieldnotes"), each one ticked as seen. */
export default function FieldNotesGallery({ images, c, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  return (
    <div className="fieldnotes-gallery" data-testid="fieldnotes-gallery">
      {images.map((img, i) => (
        <div key={i} {...photoProps(i)} className="fieldnotes-item" style={{ cursor: "zoom-in", transform: `rotate(${[-1.2, 1.4, -1.6, 1][i % 4]}deg)` }}>
          <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: photoPosition(img.focus), background: "#E9DCC0", border: "6px solid #fff", boxSizing: "border-box" }} alt={img.caption || ""} />
          {img.caption && (
            <p style={{ margin: "0.45rem 0 0", display: "flex", alignItems: "flex-start", gap: "0.4rem", color: EARTH, fontSize: "1rem", fontWeight: 700, lineHeight: 1.35 }}>
              <svg aria-hidden="true" viewBox="0 0 20 20" style={{ flexShrink: 0, width: "1.15rem", marginTop: "0.08rem" }}><rect x="1.5" y="3.5" width="14" height="14" fill="none" stroke={EARTH} strokeWidth="2" /><path d="M4 9L8 14L18 1" fill="none" stroke={boldColour(c)} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{img.caption}</span>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
