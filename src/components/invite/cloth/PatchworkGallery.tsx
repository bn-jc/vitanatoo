"use client";
import React from "react";
import type { GalleryImage, InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { WHITE, boldColour } from "../bold";
import { print } from "./prints";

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
          <div {...photoProps(i)} style={{ flex: "1.6 1 0", minWidth: 0, cursor: "zoom-in" }}>
            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
          </div>
          <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", alignItems: "flex-end", ...(img.caption ? { background: ground } : print(i, ground, 74)) }}>
            {img.caption && <p style={{ margin: 0, hyphens: "auto", padding: "0.8rem 0.6rem", color: WHITE, fontFamily: `'${f.heading}', serif`, fontSize: "1.1rem", lineHeight: 1.25, overflowWrap: "anywhere" }}>{img.caption}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
