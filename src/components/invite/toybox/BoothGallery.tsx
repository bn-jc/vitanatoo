"use client";
import React from "react";
import type { GalleryImage, InviteColors } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { PLUM, WHITE, boxColour, plastic } from "./doll";

/** The photos as strips from a photo booth (galleryLayout "booth"): two, side by side, read across. */
export default function BoothGallery({ images, c, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  const strips = images.length < 2 ? [images.map((_, i) => i)] : [0, 1].map((s) => images.map((_, i) => i).filter((i) => i % 2 === s));
  return (
    <div className="booth-gallery" data-testid="booth-gallery">
      {strips.map((strip, s) => (
        <div key={s} className="booth-strip" style={{ background: WHITE, boxShadow: `0 0 0 3px ${boxColour(c)}` }}>
          {strip.map((i) => (
            <div key={i} {...photoProps(i)} style={{ cursor: "zoom-in" }}>
              <SmallPhoto src={images[i].url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: photoPosition(images[i].focus), background: plastic(c) }} alt={images[i].caption || ""} />
              {images[i].caption && <p style={{ margin: 0, padding: "0.45rem 0.2rem 0.15rem", color: PLUM, fontSize: "0.95rem", fontWeight: 600, lineHeight: 1.3, textAlign: "center", overflowWrap: "anywhere" }}>{images[i].caption}</p>}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
