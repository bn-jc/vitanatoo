"use client";
import React, { useRef, useState } from "react";
import { COVER_PHOTO_POSITION, parseCoverFocus, toCoverFocus } from "@/lib/cover-focus";

interface CoverFocusPickerProps {
  imageUrl: string;
  /** "x% y%", or null for the default position. */
  focus: string | null | undefined;
  onChange: (focus: string | null) => void;
}

/** Arrow keys move the point this many percent. */
const KEY_STEP = 5;

/**
 * Settings > Capa: the couple taps (or drags) the part of the cover photo
 * that must stay in view, and sees it cropped as a phone and a computer
 * would show it. See src/lib/cover-focus.ts.
 */
export default function CoverFocusPicker({ imageUrl, focus, onChange }: CoverFocusPickerProps) {
  const photoRef = useRef<HTMLImageElement>(null);
  // While dragging, the point moves here and is saved once on release.
  const [dragging, setDragging] = useState<string | null>(null);
  const current = dragging ?? focus ?? null;
  const point = parseCoverFocus(current);
  const position = current ?? COVER_PHOTO_POSITION;

  const pointAt = (clientX: number, clientY: number) => {
    const rect = photoRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return toCoverFocus(((clientX - rect.left) / rect.width) * 100, ((clientY - rect.top) / rect.height) * 100);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const from = point ?? { x: 50, y: 25 };
    onChange(toCoverFocus(from.x + move[0], from.y + move[1]));
  };

  const preview = (label: string, width: number, height: number) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.35rem" }}>
      <div style={{ width, height, borderRadius: "0.6rem", overflow: "hidden", border: "1px solid hsl(var(--border))", background: "#000" }}>
        <img src={imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" }} />
      </div>
      <span style={{ fontSize: "0.7rem", color: "hsl(var(--fg2))" }}>{label}</span>
    </div>
  );

  return (
    <div className="field">
      <label className="label">Ponto de foco da capa</label>
      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.78rem", margin: "0 0 0.6rem" }}>
        Toque na parte da foto que deve ficar sempre à vista (por exemplo, os vossos rostos). Cada ecrã corta a foto de forma diferente. No estilo «Capa Foto», o cartão com os nomes fica no meio do ecrã, por cima da foto.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-start" }}>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Ponto de foco da capa"
          // A 2-D point: the value is how far down it is, the text says both.
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={point?.y ?? 25}
          aria-valuetext={point ? `${point.x}% da esquerda, ${point.y}% do topo` : "Automático"}
          onKeyDown={onKeyDown}
          onPointerDown={(e) => {
            const next = pointAt(e.clientX, e.clientY);
            if (!next) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setDragging(next);
          }}
          onPointerMove={(e) => {
            if (dragging === null) return;
            const next = pointAt(e.clientX, e.clientY);
            if (next) setDragging(next);
          }}
          onPointerUp={() => {
            if (dragging !== null) onChange(dragging);
            setDragging(null);
          }}
          onPointerCancel={() => setDragging(null)}
          style={{ position: "relative", lineHeight: 0, cursor: "crosshair", touchAction: "none", userSelect: "none", borderRadius: "0.75rem", overflow: "hidden", border: "1px solid hsl(var(--border))" }}
        >
          <img
            ref={photoRef}
            src={imageUrl}
            alt="Foto da capa"
            draggable={false}
            style={{ display: "block", maxWidth: "min(240px, 100%)", maxHeight: 240, width: "auto", height: "auto", pointerEvents: "none" }}
          />
          {point && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute", left: `${point.x}%`, top: `${point.y}%`, width: 26, height: 26,
                transform: "translate(-50%, -50%)", borderRadius: "50%", border: "3px solid white",
                boxShadow: "0 0 0 2px hsl(var(--p)), 0 2px 8px rgba(0,0,0,0.5)", pointerEvents: "none",
              }}
            />
          )}
        </div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end" }}>
          {preview("Telemóvel", 56, 120)}
          {preview("Computador", 160, 100)}
        </div>
      </div>
      <div style={{ marginTop: "0.5rem" }}>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: "0.35rem 0.8rem", fontSize: "0.75rem" }}
          disabled={!focus}
          onClick={() => onChange(null)}
        >
          {focus ? "Repor automático" : "Automático (sem ponto escolhido)"}
        </button>
      </div>
    </div>
  );
}
