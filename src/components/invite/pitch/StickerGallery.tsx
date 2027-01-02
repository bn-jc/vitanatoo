"use client";
import React from "react";
import type { GalleryImage, InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { Sticker, shirtColour } from "./football";

/** The photos as stickers stuck in an album (galleryLayout "stickers"), numbered in order. */
export default function StickerGallery({ images, c, f, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  f: InviteFonts;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  return (
    <div className="sticker-gallery" data-testid="sticker-gallery">
      {images.map((img, i) => (
        <div key={i} {...photoProps(i)} className="sticker-gallery-item" style={{ cursor: "zoom-in", transform: `rotate(${[-1.4, 1, 0.8, -1][i % 4]}deg)` }}>
          <Sticker label={img.caption} number={String(i + 1)} colour={shirtColour(c)} body={f.body} heading={f.heading} style={{ height: "100%" }}>
            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: "4 / 5", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
          </Sticker>
        </div>
      ))}
    </div>
  );
}
