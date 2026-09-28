"use client";
import React from "react";
import { ArrowLeft, ChevronRight, X } from "lucide-react";
import type { GalleryImage } from "@/lib/invitations";

interface GalleryLightboxProps {
  selectedImg: number | null;
  setSelectedImg: React.Dispatch<React.SetStateAction<number | null>>;
  galleryImages: GalleryImage[];
}

export default function GalleryLightbox({
  selectedImg,
  setSelectedImg,
  galleryImages
}: GalleryLightboxProps) {
  if (selectedImg === null || !galleryImages || galleryImages.length === 0) return null;

  return (
    <div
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
      onClick={() => setSelectedImg(null)}
    >
      {/* Close button */}
      <button
        aria-label="Fechar"
        onClick={() => setSelectedImg(null)}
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
            setSelectedImg(prev => (prev !== null && prev > 0 ? prev - 1 : galleryImages.length - 1));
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
            setSelectedImg(prev => (prev !== null && prev < galleryImages.length - 1 ? prev + 1 : 0));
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
          src={galleryImages[selectedImg].url}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            borderRadius: "1rem",
            boxShadow: "0 30px 60px rgba(0,0,0,0.5)"
          }}
          alt={galleryImages[selectedImg].caption || ""}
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
          {galleryImages[selectedImg].caption && (
            <div style={{ fontSize: "0.95rem", marginBottom: "0.25rem" }}>
              {galleryImages[selectedImg].caption}
            </div>
          )}
          <div style={{ fontSize: "0.9rem", opacity: 0.7 }}>
            {selectedImg + 1} / {galleryImages.length}
          </div>
        </div>
      </div>
    </div>
  );
}
