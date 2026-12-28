"use client";
import React, { useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import LowResBadge from "./LowResBadge";
import { COVER_PHOTO_POSITION } from "@/lib/cover-focus";
import { isLowResPhoto } from "@/lib/photo-quality";

interface PhotoUploadTileProps {
  field: string;
  imageUrl: string | null | undefined;
  /** Where the photo sits in the tile (a CSS position); the photos' default without one. */
  position?: string;
  uploading: string | null;
  uploadLabel: string;
  height: string;
  changeLabel: string;
  emptyFallback?: React.ReactNode;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>, field: string) => void;
}

export default function PhotoUploadTile({
  field, imageUrl, position = COVER_PHOTO_POSITION, uploading, uploadLabel, height, changeLabel, emptyFallback, onFileSelect,
}: PhotoUploadTileProps) {
  // Which photo was found too small (the URL, so a new upload clears it).
  const [lowResUrl, setLowResUrl] = useState<string | null>(null);
  return (
    <div className="upload-zone" role="button" tabIndex={0} aria-label={imageUrl ? changeLabel : "Adicionar foto"} style={{ height }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (document.getElementById(field) as HTMLInputElement | null)?.click(); } }}
      onClick={() => {
      const el = document.getElementById(field) as HTMLInputElement | null;
      if (el) el.click();
    }}>
      {uploading === field ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
          <Loader2 className="spin" size={24} />
          <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{uploadLabel}</span>
        </div>
      ) : imageUrl ? (
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <img src={imageUrl} alt={changeLabel} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position }}
            onLoad={(e) => setLowResUrl(isLowResPhoto(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight) ? imageUrl : null)} />
          {lowResUrl === imageUrl && <LowResBadge style={{ top: "0.5rem", left: "0.5rem" }} />}
          <div className="upload-overlay" style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.25rem",
            color: "white",
            opacity: 0,
            transition: "opacity 0.2s"
          }}>
            <Camera size={20} />
            <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>{changeLabel}</span>
          </div>
          <div style={{
            position: "absolute",
            bottom: "0.5rem",
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            color: "white",
            padding: "0.25rem 0.6rem",
            borderRadius: "1rem",
            fontSize: "0.7rem",
            fontWeight: 500,
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
            pointerEvents: "none"
          }}>
            <Camera size={12} />
            <span>Alterar</span>
          </div>
        </div>
      ) : emptyFallback ?? (
        // No photo yet: say so, rather than a broken image.
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", color: "hsl(var(--fg2))" }}>
          <Camera size={22} style={{ color: "hsl(var(--p))" }} />
          <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>Adicionar foto</span>
        </div>
      )}
      <input id={field} type="file" accept="image/*" style={{ display: "none" }} onChange={e => onFileSelect(e, field)} />
    </div>
  );
}
