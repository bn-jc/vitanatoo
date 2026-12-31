"use client";
import React from "react";
import type { GalleryImage, InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import { Panel } from "./manga";

/** The photos' rows: one across, then two side by side, and so on, with none left alone in a pair. */
export function mangaRows(count: number): number[][] {
  const rows: number[][] = [];
  let wide = count !== 2;
  for (let i = 0; i < count; ) {
    const left = count - i;
    const size = left === 1 || (wide && left !== 2) ? 1 : 2;
    rows.push(size === 1 ? [i] : [i, i + 1]);
    i += size;
    wide = size === 2;
  }
  return rows;
}

const WIDE = "polygon(0 0, 100% 0, 100% 100%, 0 100%)";
const PAIR = ["polygon(0 0, 100% 0, 86% 100%, 0 100%)", "polygon(14% 0, 100% 0, 100% 100%, 0 100%)"];

/** Photos in the frames of a manga page (galleryLayout "panels"), the gutter between two of them cut at a slant. */
export default function MangaGallery({ images, c, f, photoProps }: {
  images: GalleryImage[];
  c: InviteColors;
  f: InviteFonts;
  /** Makes photo `i` open the lightbox. */
  photoProps: (i: number) => React.HTMLAttributes<HTMLElement>;
}) {
  return (
    <div data-testid="manga-gallery" style={{ width: "100%", maxWidth: 760, display: "flex", flexDirection: "column", gap: 9 }}>
      {mangaRows(images.length).map((row) => (
        <div key={row[0]} style={{ display: "flex" }}>
          {row.map((i, k) => {
            const img = images[i];
            const pair = row.length > 1;
            return (
              <div key={i} {...photoProps(i)} className="manga-frame" style={{ position: "relative", minWidth: 0, flex: "1 1 0", cursor: "zoom-in", ...(pair && k ? { marginLeft: "calc(-6.6% + 9px)" } : {}), clipPath: pair ? PAIR[k] : undefined }}>
                <Panel shape={pair ? PAIR[k] : WIDE} line={c.text} bg={c.bg} style={{ height: "100%" }} inner={{ display: "flex", flexDirection: "column" }}>
                  <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ display: "block", width: "100%", aspectRatio: pair ? "4 / 5" : "8 / 5", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
                  {/* Under the picture: over it, it hides the joke. */}
                  {img.caption && <p style={{ flex: 1, boxSizing: "border-box", margin: 0, padding: `0.6rem ${pair && !k ? "19%" : "0.8rem"} 0.7rem 0.8rem`, borderTop: `4px solid ${c.text}`, fontFamily: `'${f.body}', sans-serif`, fontSize: "0.98rem", fontWeight: 700, lineHeight: 1.3, color: c.text, textAlign: "left", overflowWrap: "anywhere" }}>{img.caption}</p>}
                </Panel>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
