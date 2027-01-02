"use client";
import React, { useState } from "react";
import { Image as ImgIcon, Plus, Trash2, Loader2, Move } from "lucide-react";
import type { GalleryImage } from "@/lib/invitations";
import { galleryPhotoFocus, photoPosition } from "@/lib/cover-focus";
import CoverFocusPicker from "../CoverFocusPicker";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import { uploadLabel } from "./uploadLabel";
import LowResBadge from "../LowResBadge";
import { isLowResPhoto } from "@/lib/photo-quality";

/** The gallery's crops of one photo, for the focus picker's previews (sizes
 * in the shape of the grid tile, the carousel card and the polaroid). */
const GALLERY_PREVIEWS = [
  { label: "Grelha", width: 90, height: 90 },
  { label: "Carrossel", width: 72, height: 96 },
  { label: "Polaroid", width: 84, height: 90 },
];

/** "Galeria de Fotos": heading, the photos (with captions) and how they're laid out. */
export default function GallerySettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect, removeGalleryImage, updateGalleryCaption } = useSettingsContext();
  // The photo being moved, if any.
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  // Photos found too small to look sharp, by URL (isLowResPhoto).
  const [lowRes, setLowRes] = useState<Record<string, boolean>>({});
  if (!inv) return null;
  const photos = inv.galleryImages || [];
  const focusPhoto = focusIndex !== null ? photos[focusIndex] : undefined;

  const setPhotoFocus = (i: number, focus: string | null) => {
    const next = photos.map((img, j): GalleryImage => {
      if (j !== i) return img;
      const rest: GalleryImage = { ...img };
      delete rest.focus;
      return focus ? { ...rest, focus } : rest;
    });
    updateInv({ galleryImages: next });
  };

  return (
    <SettingsSection
      id="gallery" icon={<ImgIcon size={18} />} title="Galeria de Fotos" fillWhenAsked previewTarget="gallery"
      summary={photos.length ? `${photos.length} ${photos.length === 1 ? "foto" : "fotos"}` : "Ainda sem fotos."}
      enabled={!!inv.showGallery} onToggle={(v) => updateInv({ showGallery: v })}
    >
      <SectionHeadingField value={inv.galleryTitle} placeholder="Galeria de Fotos" onChange={(v) => updateInv({ galleryTitle: v })} />
      <div className="field">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.6rem" }}>
          <label className="label" style={{ margin: 0 }}>Fotos</label>
          <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} onClick={() => document.getElementById("gal-up")?.click()} disabled={uploading === "gallery"}>
            {uploading === "gallery"
              ? <><Loader2 size={14} className="spin" /> {uploadLabel("gallery", uploadProgress, uploadFileIndex, uploadTotalFiles)}</>
              : <><Plus size={14} /> Adicionar fotos</>}
          </button>
          <input id="gal-up" type="file" accept="image/*" multiple style={{ display: "none" }} onChange={(e) => handleFileSelect(e, "gallery")} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "0.85rem" }}>
          {photos.map((img, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <div style={{ position: "relative", aspectRatio: "1", borderRadius: "1rem", overflow: "hidden", border: "1px solid hsl(var(--border))" }}>
                <img src={img.url} loading="lazy" decoding="async" alt={img.caption || "Foto da galeria"} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photoPosition(img.focus) }}
                  onLoad={(e) => { const low = isLowResPhoto(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight); setLowRes((m) => (m[img.url] === low ? m : { ...m, [img.url]: low })); }} />
                {lowRes[img.url] && <LowResBadge style={{ bottom: "0.4rem", left: "0.4rem" }} />}
                <button type="button" onClick={() => setFocusIndex(focusIndex === i ? null : i)} aria-pressed={focusIndex === i} aria-label={`Ajustar a posição da foto ${i + 1}`} title="Ajustar posição" style={{ position: "absolute", top: "0.4rem", left: "0.4rem", background: focusIndex === i ? "hsl(var(--p-fill))" : "rgba(0,0,0,0.55)", color: "white", border: "none", borderRadius: "50%", width: "2.5rem", height: "2.5rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Move size={16} />
                </button>
                <button type="button" onClick={() => removeGalleryImage(i)} aria-label="Remover foto" title="Remover foto" style={{ position: "absolute", top: "0.4rem", right: "0.4rem", background: "rgba(0,0,0,0.55)", color: "white", border: "none", borderRadius: "50%", width: "2.5rem", height: "2.5rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Trash2 size={16} />
                </button>
              </div>
              <input type="text" className="input" placeholder="Legenda (opcional)" value={img.caption || ""} onChange={(e) => updateGalleryCaption(i, e.target.value)} style={{ fontSize: "0.75rem", padding: "0.4rem 0.6rem" }} />
            </div>
          ))}
          {photos.length === 0 && (
            <button type="button" onClick={() => document.getElementById("gal-up")?.click()} style={{ gridColumn: "1/-1", padding: "2.5rem 1rem", textAlign: "center", color: "hsl(var(--fg2))", border: "2px dashed hsl(var(--border))", borderRadius: "1rem", background: "none", font: "inherit", cursor: "pointer" }}>
              Ainda sem fotos — toque para adicionar.
            </button>
          )}
        </div>
        {focusPhoto && focusIndex !== null && (
          <div style={{ marginTop: "1rem", padding: "1rem", borderRadius: "1rem", border: "1px solid hsl(var(--border))" }}>
            <CoverFocusPicker
              key={focusPhoto.url}
              imageUrl={focusPhoto.url}
              focus={galleryPhotoFocus(focusPhoto)}
              onChange={(focus) => setPhotoFocus(focusIndex, focus)}
              label={`Posição da foto ${focusIndex + 1}`}
              hint="Arraste a foto dentro da moldura até ficar como quer. O mosaico e a foto ampliada mostram-na inteira."
              previews={GALLERY_PREVIEWS}
            />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFocusIndex(null)}>
              Feito
            </button>
          </div>
        )}
      </div>
      <div className="field">
        <label className="label">Como mostrar as fotos</label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(5.5rem, 1fr))", gap: "0.5rem" }}>
          {([{ id: "grid", label: "Grelha" }, { id: "carousel", label: "Carrossel" }, { id: "masonry", label: "Mosaico" }, { id: "stacked", label: "Polaroid" }, { id: "plates", label: "Em pratos" }, { id: "string", label: "No fio" }, { id: "panels", label: "Quadradinhos" }, { id: "stickers", label: "Cromos" }, { id: "booth", label: "Tiras de fotos" }, { id: "fieldnotes", label: "Caderno" }, { id: "patchwork", label: "Manta" }, { id: "sleeves", label: "Discos" }] as const).map((l) => {
            const on = (inv.galleryLayout || "grid") === l.id;
            return (
              <button key={l.id} type="button" aria-pressed={on} className={`btn ${on ? "btn-primary" : "btn-ghost"}`} style={{ padding: "0.5rem", fontSize: "0.8rem", color: on ? "white" : undefined }} onClick={() => updateInv({ galleryLayout: l.id })}>
                {l.label}
              </button>
            );
          })}
        </div>
      </div>
    </SettingsSection>
  );
}
