"use client";
import React from "react";
import type { GalleryImage, InviteColors } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { creamColour, iceColour } from "./cake";

/** A paper doily: a round with a scalloped edge and a hole in each scallop. */
const LACE = Array.from({ length: 28 }, (_, i) => {
  const a = (i * Math.PI) / 14;
  return [(Math.cos(a) * 92).toFixed(1), (Math.sin(a) * 92).toFixed(1)];
});

/** The photos served on plates, each on its doily (galleryLayout "plates"): a large one, then two by two. */
export default function PlatesGallery({ images, c, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  const ice = iceColour(c);
  return (
    <div className="plates-gallery" data-testid="plates-gallery">
      {images.map((img, i) => (
        <div key={i} className="plates-item">
          <div {...photoProps(i)} style={{ position: "relative", aspectRatio: "1", borderRadius: "50%", cursor: "zoom-in" }}>
            <svg aria-hidden="true" viewBox="-102 -102 204 204" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              <g fill={creamColour(c)}><circle r="93" />{LACE.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="10" />)}</g>
              <g fill={ice}>{LACE.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="2.6" />)}</g>
              <circle r="83" fill={ice} />
            </svg>
            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ position: "absolute", left: "11.5%", top: "11.5%", display: "block", width: "77%", height: "77%", borderRadius: "50%", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
          </div>
          {img.caption && <p style={{ margin: "0.7rem 0 0", fontSize: "1rem", fontWeight: 600, lineHeight: 1.35, color: c.text, textAlign: "center", textWrap: "balance", overflowWrap: "anywhere" }}>{img.caption}</p>}
        </div>
      ))}
    </div>
  );
}
