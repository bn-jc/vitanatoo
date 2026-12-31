"use client";
import React from "react";
import type { GalleryImage, InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";

/** Photos hung with pegs from a thread that crosses the page (galleryLayout
 * "string"). Each piece draws its own dip of the thread, so the line never
 * breaks however many fit on a row. */
export default function StringGallery({ images, c, f, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  f: InviteFonts;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  return (
    <div className="string-gallery" data-testid="string-gallery">
      {images.map((img, i) => (
        <div key={i} className="string-gallery-item">
          <svg aria-hidden="true" viewBox="0 0 100 28" preserveAspectRatio="none" fill="none" stroke={c.primary} strokeWidth="2.5" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 28 }}>
            <path vectorEffect="non-scaling-stroke" d="M0 2Q50 48 100 2" />
          </svg>
          <div {...photoProps(i)} className="string-gallery-photo" style={{ transform: `rotate(${[-2.2, 1.6, 1.9, -1.4][i % 4]}deg)` }}>
            <span aria-hidden="true" style={{ position: "absolute", zIndex: 1, top: -13, left: "50%", width: 11, height: 30, marginLeft: -5.5, borderRadius: 3, background: `linear-gradient(90deg, rgba(255,255,255,0.12) 2px, rgba(255,255,255,0.5) 2px 4px, transparent 4px), linear-gradient(transparent 12px, rgba(0,0,0,0.45) 12px 14px, transparent 14px), ${c.primary}` }} />
            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: "4 / 5", objectFit: "cover", objectPosition: photoPosition(img.focus), borderRadius: "0.9rem" }} alt={img.caption || ""} />
            {img.caption && <p style={{ margin: "0.6rem 0 0", fontFamily: `'${f.body}', sans-serif`, fontSize: "0.95rem", lineHeight: 1.35, color: c.text, textAlign: "center", overflowWrap: "anywhere" }}>{img.caption}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
