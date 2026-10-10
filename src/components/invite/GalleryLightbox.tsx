"use client";
import React, { useCallback, useEffect, useRef } from "react";
import { ArrowLeft, ChevronRight, X } from "lucide-react";
import type { GalleryImage } from "@/lib/invitations";

interface GalleryLightboxProps {
  selectedImg: number | null;
  setSelectedImg: React.Dispatch<React.SetStateAction<number | null>>;
  galleryImages: GalleryImage[];
}

// A horizontal swipe at least this long, and clearly more sideways than
// up or down, moves to the next or previous photo.
const SWIPE_MIN_PX = 50;

export default function GalleryLightbox({
  selectedImg,
  setSelectedImg,
  galleryImages
}: GalleryLightboxProps) {
  const isOpen = selectedImg !== null && !!galleryImages && galleryImages.length > 0;
  const count = galleryImages?.length ?? 0;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const close = useCallback(() => setSelectedImg(null), [setSelectedImg]);
  const showPrev = useCallback(() => setSelectedImg(prev => (prev !== null && prev > 0 ? prev - 1 : count - 1)), [setSelectedImg, count]);
  const showNext = useCallback(() => setSelectedImg(prev => (prev !== null && prev < count - 1 ? prev + 1 : 0)), [setSelectedImg, count]);

  // While open: focus starts on the close button, Escape closes, the arrow
  // keys move between photos and Tab stays inside. Closing hands focus back
  // to whatever opened it (the gallery photo).
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); showPrev(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); showNext(); }
      else if (e.key === "Tab" && dialogRef.current) {
        const buttons = [...dialogRef.current.querySelectorAll("button")];
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus?.({ preventScroll: true });
    };
  }, [isOpen, close, showPrev, showNext]);

  if (!isOpen) return null;

  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || e.touches.length > 0) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) showNext(); else showPrev();
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Galeria de fotos"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(0,0,0,0.95)",
        backdropFilter: "blur(10px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        animation: "fade-in 0.3s ease-out"
      }}
      onClick={close}
    >
      {/* Close button */}
      <button
        ref={closeRef}
        aria-label="Fechar"
        onClick={close}
        style={{
          position: "absolute",
          top: "1rem",
          right: "1rem",
          background: "rgba(255,255,255,0.1)",
          border: "none",
          color: "white",
          cursor: "pointer",
          padding: 0,
          width: "3.5rem",
          height: "3.5rem",
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 10001,
          touchAction: "manipulation",
          WebkitTapHighlightColor: "transparent"
        }}
      >
        <X size={28} />
      </button>

      {/* Navigation: above the photo, which on a phone is as wide as the
          screen and would otherwise cover both arrows. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 10001,
          pointerEvents: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 1rem"
        }}
      >
        <button
          aria-label="Foto anterior"
          onClick={(e) => {
            e.stopPropagation();
            showPrev();
          }}
          style={{
            pointerEvents: "auto",
            background: "rgba(255,255,255,0.15)",
            border: "none",
            color: "white",
            width: "4rem",
            height: "4rem",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            touchAction: "manipulation",
            WebkitTapHighlightColor: "transparent",
            backdropFilter: "blur(4px)"
          }}
        >
          <ArrowLeft size={24} />
        </button>
        <button
          aria-label="Foto seguinte"
          onClick={(e) => {
            e.stopPropagation();
            showNext();
          }}
          style={{
            pointerEvents: "auto",
            background: "rgba(255,255,255,0.15)",
            border: "none",
            color: "white",
            width: "4rem",
            height: "4rem",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            touchAction: "manipulation",
            WebkitTapHighlightColor: "transparent",
            backdropFilter: "blur(4px)"
          }}
        >
          <ChevronRight size={24} />
        </button>
      </div>

      <div style={{ maxWidth: "90vw", maxHeight: "90vh", position: "relative" }} onClick={e => e.stopPropagation()}>
        <img
          src={galleryImages[selectedImg!].url}
          style={{
            // Sized by the screen, not the container (which has no height of
            // its own), so a big photo shrinks to fit, leaving room for the
            // counter under it.
            display: "block",
            maxWidth: "90vw",
            maxHeight: "calc(90vh - 4rem)",
            width: "auto",
            height: "auto",
            objectFit: "contain",
            borderRadius: "1rem",
            boxShadow: "0 30px 60px rgba(0,0,0,0.5)"
          }}
          alt={galleryImages[selectedImg!].caption || ""}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-3rem",
            left: 0,
            right: 0,
            textAlign: "center",
            color: "white"
          }}
        >
          {galleryImages[selectedImg!].caption && (
            <div style={{ fontSize: "0.95rem", marginBottom: "0.25rem" }}>
              {galleryImages[selectedImg!].caption}
            </div>
          )}
          <div style={{ fontSize: "0.9rem", opacity: 0.7 }} aria-live="polite">
            {selectedImg! + 1} / {galleryImages.length}
          </div>
        </div>
      </div>
    </div>
  );
}
