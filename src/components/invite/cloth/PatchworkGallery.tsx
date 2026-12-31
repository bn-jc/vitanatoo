"use client";
import React from "react";
import type { GalleryImage, InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { WHITE, boldColour } from "../bold";
import { BRICK, print } from "./prints";

/** The photos sewn into a quilt (galleryLayout "patchwork"): each beside a patch, which carries its caption. */
export default function PatchworkGallery({ images, c, f, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  f: InviteFonts;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  const ground = boldColour(c);
  return (
    <div data-testid="patchwork-gallery" style={{ width: "100%", maxWidth: 640, overflow: "hidden", borderRadius: "0.4rem", border: `8px solid ${ground}`, boxSizing: "border-box", background: ground, display: "flex", flexDirection: "column", gap: 5 }}>
      {images.map((img, i) => (
        <div key={i} style={{ display: "flex", flexDirection: i % 2 ? "row-reverse" : "row", gap: 5 }}>
          <div {...photoProps(i)} className="stitched" style={{ flex: "1.6 1 0", minWidth: 0, cursor: "zoom-in", ...print(i + 1, i % 2 ? BRICK : ground, 74, true) }}>
            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
          </div>
          <div className="stitched" style={{ flex: "1 1 0", minWidth: 0, display: "flex", alignItems: "flex-end", ...print(i, i % 2 ? ground : BRICK, 74, !!img.caption) }}>
            {img.caption && <p style={{ margin: 0, hyphens: "auto", width: "100%", boxSizing: "border-box", padding: "0.7rem 0.75rem 1rem", background: i % 2 ? ground : BRICK, color: WHITE, fontFamily: `'${f.heading}', serif`, fontSize: "1.1rem", lineHeight: 1.25, overflowWrap: "anywhere" }}>{img.caption}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
