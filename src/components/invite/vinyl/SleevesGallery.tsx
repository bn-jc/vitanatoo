"use client";
import React from "react";
import type { GalleryImage, InviteColors } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { boldColour } from "../bold";
import { Disc, GOLD } from "./Disc";

/** The photos as record sleeves (galleryLayout "sleeves"), each with its record coming out. */
export default function SleevesGallery({ images, c, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  return (
    <div className="sleeves-gallery" data-testid="sleeves-gallery">
      {images.map((img, i) => (
        <div key={i} {...photoProps(i)} style={{ cursor: "zoom-in", minWidth: 0 }}>
          <div style={{ position: "relative", paddingRight: "16%" }}>
            <Disc tone={i % 3 === 0 ? "gold" : "black"} label={0.36} labelColour={GOLD} style={{ position: "absolute", right: 0, top: "3%", height: "94%" }} />
            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ position: "relative", display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: photoPosition(img.focus), background: boldColour(c), boxShadow: "3px 0 8px rgba(0,0,0,0.35)" }} alt={img.caption || ""} />
          </div>
          {img.caption && <p style={{ margin: "0.6rem 0 0", color: c.text, fontSize: "1rem", fontWeight: 600, lineHeight: 1.35, textAlign: "left", overflowWrap: "anywhere" }}>{img.caption}</p>}
        </div>
      ))}
    </div>
  );
}
