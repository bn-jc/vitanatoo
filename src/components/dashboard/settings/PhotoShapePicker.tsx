"use client";
import React from "react";

export type PhotoShapeId = 'arch' | 'diamond' | 'circle' | 'square' | 'squircle' | 'polaroid' | 'heart' | 'original';

const SHAPES: { id: PhotoShapeId; label: string }[] = [
  { id: 'arch', label: 'Arco' },
  { id: 'diamond', label: 'Diamante' },
  { id: 'circle', label: 'Circular' },
  { id: 'square', label: 'Quadrado' },
  { id: 'squircle', label: 'Squircle' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'heart', label: 'Coração' },
  { id: 'original', label: 'Sem Corte' },
];

const SWATCH_SIZE = 44;

// Same normalized (objectBoundingBox) heart curve used for the real photo
// clip-path on the public invite page (see InviteClient.tsx's <clipPath>),
// scaled to absolute swatch pixels so it works without an external <svg> def.
function heartClipPath(size: number) {
  const p = (n: number) => Number((n * size).toFixed(2));
  return `path("M ${p(0.5)},${p(0.25)} C ${p(0.5)},${p(0.25)} ${p(0.35)},${p(0.03)} ${p(0.18)},${p(0.03)} `
    + `C ${p(0.08)},${p(0.03)} 0,${p(0.11)} 0,${p(0.23)} C 0,${p(0.4)} ${p(0.18)},${p(0.58)} ${p(0.5)},${p(0.88)} `
    + `C ${p(0.82)},${p(0.58)} ${p(1)},${p(0.4)} ${p(1)},${p(0.23)} C ${p(1)},${p(0.11)} ${p(0.92)},${p(0.03)} ${p(0.82)},${p(0.03)} `
    + `C ${p(0.65)},${p(0.03)} ${p(0.5)},${p(0.25)} ${p(0.5)},${p(0.25)} Z")`;
}

function ShapeSwatch({ shape, primaryColor, secondaryColor }: { shape: PhotoShapeId; primaryColor: string; secondaryColor: string }) {
  const gradient = `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`;
  const base: React.CSSProperties = { width: SWATCH_SIZE, height: SWATCH_SIZE, flexShrink: 0 };

  if (shape === 'polaroid') {
    return (
      <div style={{ ...base, background: "#fff", borderRadius: 2, padding: "4px 4px 9px", boxSizing: "border-box", boxShadow: "0 3px 8px rgba(0,0,0,0.18)" }}>
        <div style={{ width: "100%", height: "100%", background: gradient }} />
      </div>
    );
  }

  if (shape === 'original') {
    return (
      <div style={{ ...base, borderRadius: "0.5rem", border: `2px dashed ${primaryColor}80`, background: "transparent" }} />
    );
  }

  const shapeStyle: React.CSSProperties = (() => {
    switch (shape) {
      case 'circle': return { borderRadius: "50%" };
      case 'arch': return { borderRadius: `${SWATCH_SIZE / 2}px ${SWATCH_SIZE / 2}px 4px 4px` };
      case 'square': return { borderRadius: "0.5rem" };
      case 'squircle': return { borderRadius: "40%" };
      case 'diamond': return { borderRadius: 4, transform: "scale(0.75) rotate(45deg)" };
      case 'heart': return { clipPath: heartClipPath(SWATCH_SIZE) };
      default: return { borderRadius: "0.5rem" };
    }
  })();

  return <div style={{ ...base, background: gradient, boxShadow: "0 3px 8px rgba(0,0,0,0.18)", ...shapeStyle }} />;
}

interface PhotoShapePickerProps {
  value: string;
  onChange: (shape: PhotoShapeId) => void;
  primaryColor?: string;
  secondaryColor?: string;
}

export default function PhotoShapePicker({ value, onChange, primaryColor = "#9E7E56", secondaryColor = "#C5A880" }: PhotoShapePickerProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: "0.6rem" }}>
      {SHAPES.map(s => {
        const isSelected = value === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(s.id)}
            className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              padding: "0.75rem 0.5rem",
              fontSize: "0.78rem",
              color: isSelected ? "white" : undefined
            }}
          >
            <ShapeSwatch shape={s.id} primaryColor={primaryColor} secondaryColor={secondaryColor} />
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
