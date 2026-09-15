"use client";
import React, { useEffect, useRef, useState } from "react";
import { X, Languages } from "lucide-react";
import type { LyricLine } from "@/lib/invitations";

interface LyricsOverlayProps {
  lyrics: LyricLine[];
  audioRef: React.RefObject<HTMLAudioElement | null>;
  color: string;
  onClose: () => void;
}

export default function LyricsOverlay({ lyrics, audioRef, color, onClose }: LyricsOverlayProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lang, setLang] = useState<"pt" | "en">("pt");
  const activeLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      const t = audio.currentTime;
      let idx = 0;
      for (let i = 0; i < lyrics.length; i++) {
        if (lyrics[i].time <= t) idx = i;
        else break;
      }
      setActiveIndex(idx);
    };

    onTimeUpdate();
    audio.addEventListener("timeupdate", onTimeUpdate);
    return () => audio.removeEventListener("timeupdate", onTimeUpdate);
  }, [audioRef, lyrics]);

  useEffect(() => {
    activeLineRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [activeIndex]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Letra da música"
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 2000,
        background: "rgba(10,10,12,0.88)", backdropFilter: "blur(10px)",
        display: "flex", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ width: "100%", maxWidth: "560px", height: "100%", display: "flex", flexDirection: "column", padding: "1.5rem" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setLang(l => (l === "pt" ? "en" : "pt"))}
            style={{
              display: "flex", alignItems: "center", gap: "0.4rem",
              background: "rgba(255,255,255,0.1)", border: `1px solid ${color}40`,
              borderRadius: "999px", padding: "0.5rem 1rem", color: "white",
              cursor: "pointer", fontSize: "0.85rem", fontWeight: 700,
            }}
          >
            <Languages size={14} /> {lang === "pt" ? "Português" : "English"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar letra"
            style={{
              background: "rgba(255,255,255,0.1)", border: "none", borderRadius: "50%",
              width: "2.25rem", height: "2.25rem", display: "flex", alignItems: "center",
              justifyContent: "center", color: "white", cursor: "pointer",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            flex: 1, overflowY: "auto", display: "flex", flexDirection: "column",
            gap: "1.15rem", padding: "2.5rem 0", textAlign: "center",
            maskImage: "linear-gradient(to bottom, transparent, black 8%, black 92%, transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent, black 8%, black 92%, transparent)",
          }}
        >
          {lyrics.map((line, i) => (
            <div
              key={i}
              ref={i === activeIndex ? activeLineRef : undefined}
              style={{
                fontFamily: "var(--serif)",
                fontSize: i === activeIndex ? "1.4rem" : "1.05rem",
                fontWeight: i === activeIndex ? 700 : 400,
                color: i === activeIndex ? color : "rgba(255,255,255,0.4)",
                transition: "color 0.3s ease, font-size 0.3s ease",
                lineHeight: 1.4,
              }}
            >
              {lang === "pt" ? line.pt : line.en}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
