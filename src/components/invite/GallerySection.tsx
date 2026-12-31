"use client";
import type { KeyboardEvent, ReactNode } from "react";
import type { GalleryImage, Invitation, InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SectionTitle from "./SectionTitle";
import { useInviteLayout } from "./InviteLayoutContext";
import PlatesGallery from "./candles/PlatesGallery";
import StringGallery from "./thread/StringGallery";
import MangaGallery from "./panels/MangaGallery";
import FieldNotesGallery from "./trail/FieldNotesGallery";
import PatchworkGallery from "./cloth/PatchworkGallery";
import SleevesGallery from "./vinyl/SleevesGallery";
import BoothGallery from "./toybox/BoothGallery";
import StickerGallery from "./pitch/StickerGallery";
import SmallPhoto from "./SmallPhoto";

interface GallerySectionProps {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  /** Opens the lightbox on photo `i`. */
  onOpen: (i: number) => void;
  renderScrollButton: (currentId: string) => ReactNode;
}

const CAPTION_STYLE: React.CSSProperties = { position: "absolute", bottom: 0, left: 0, right: 0, padding: "1.5rem 1rem 0.75rem", background: "linear-gradient(to top, rgba(0,0,0,0.65), transparent)", color: "white", fontSize: "0.85rem", textAlign: "center" };

function Caption({ text }: { text?: string }) {
  return text ? <div style={CAPTION_STYLE}>{text}</div> : null;
}

function CroppedPhoto({ img }: { img: GalleryImage }) {
  return <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />;
}

/** The invitation's photo gallery, in the layout the couple chose; each photo opens the lightbox. */
export default function GallerySection({ inv, c, f, onOpen, renderScrollButton }: GallerySectionProps) {
  const magazine = useInviteLayout() === "magazine";
  if (!inv.showGallery || !(inv.galleryImages?.length > 0)) return null;
  const images = inv.galleryImages;

  // Gallery photos open the lightbox, so they behave as buttons: reachable
  // with Tab, named for screen readers, opened with Enter or Space too.
  const photoProps = (i: number) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": images[i]?.caption || `Ver foto ${i + 1}`,
    onClick: () => onOpen(i),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(i); }
    },
  });

  return (
    <section id="gallery" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: magazine ? "clamp(4rem, 14vw, 7rem) var(--mag-gutter) 0" : "4rem 1.5rem", boxSizing: "border-box" }}>
      {inv.galleryTitle && inv.galleryTitle.trim() !== "" && (
        <SectionTitle title={inv.galleryTitle} colors={c} fonts={f} />
      )}

      {(!inv.galleryLayout || inv.galleryLayout === 'grid') && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(300px, 100%), 1fr))", gap: "1.5rem", width: "100%" }}>
          {images.map((img, i) => (
            <div
              key={i}
              {...photoProps(i)}
              className="gallery-grid-item"
              style={{ position: "relative", aspectRatio: "1", borderRadius: "1.5rem", overflow: "hidden", border: `1px solid ${c.primary}10`, cursor: "zoom-in" }}
            >
              <CroppedPhoto img={img} />
              <Caption text={img.caption} />
            </div>
          ))}
        </div>
      )}

      {inv.galleryLayout === 'carousel' && (
        // The magazine's strip runs edge to edge, the next photo showing past the screen.
        <div style={magazine ? { position: "relative", left: "50%", transform: "translateX(-50%)", width: "100vw", alignSelf: "flex-start" } : { position: "relative", width: "100%", padding: "1rem 0" }}>
          <div className="carousel-track no-scrollbar">
            {images.map((img, i) => (
              <div key={i} {...photoProps(i)} className="carousel-card" style={{ position: "relative" }}>
                <CroppedPhoto img={img} />
                <Caption text={img.caption} />
              </div>
            ))}
          </div>
          {!magazine && (
            <div style={{ textAlign: "center", marginTop: "1rem", color: c.muted, fontSize: "0.8rem", fontStyle: "italic" }}>
              ← Deslize para ver mais →
            </div>
          )}
        </div>
      )}

      {inv.galleryLayout === 'masonry' && (
        <div style={{ columnCount: 3, columnGap: "1.5rem", width: "100%" }} className="masonry-gallery">
          {images.map((img, i) => (
            <div
              key={i}
              {...photoProps(i)}
              style={{
                position: "relative",
                marginBottom: "1.5rem",
                breakInside: "avoid",
                borderRadius: "1.5rem",
                overflow: "hidden",
                cursor: "zoom-in",
                boxShadow: "0 10px 30px rgba(0,0,0,0.05)"
              }}
            >
              <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ width: "100%", display: "block" }} alt={img.caption || ""} />
              <Caption text={img.caption} />
            </div>
          ))}
        </div>
      )}

      {inv.galleryLayout === 'stacked' && (
        <div className="polaroid-grid">
          {images.map((img, i) => (
            <div key={i} {...photoProps(i)} className="polaroid-card">
              <div style={{ width: "100%", height: "85%", overflow: "hidden", marginBottom: "0.5rem" }}>
                <CroppedPhoto img={img} />
              </div>
              <div style={{ fontSize: "0.7rem", color: "#666", textAlign: "center", fontFamily: "var(--serif)" }}>{img.caption || "Momentos Especiais"}</div>
            </div>
          ))}
        </div>
      )}
      {inv.galleryLayout === 'plates' && <PlatesGallery images={images} c={c} photoProps={photoProps} />}
      {inv.galleryLayout === 'string' && <StringGallery images={images} c={c} f={f} photoProps={photoProps} />}
      {inv.galleryLayout === 'panels' && <MangaGallery images={images} c={c} f={f} photoProps={photoProps} />}
      {inv.galleryLayout === 'fieldnotes' && <FieldNotesGallery images={images} c={c} photoProps={photoProps} />}
      {inv.galleryLayout === 'patchwork' && <PatchworkGallery images={images} c={c} f={f} photoProps={photoProps} />}
      {inv.galleryLayout === 'sleeves' && <SleevesGallery images={images} c={c} photoProps={photoProps} />}
      {inv.galleryLayout === 'booth' && <BoothGallery images={images} c={c} photoProps={photoProps} />}
      {inv.galleryLayout === 'stickers' && <StickerGallery images={images} c={c} f={f} photoProps={photoProps} />}
      {renderScrollButton('gallery')}
    </section>
  );
}
