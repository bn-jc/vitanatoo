"use client";
import { useRef, useState } from "react";
import { DEFAULT_COVER_FOCUS, parseCoverFocus, toCoverFocus } from "@/lib/cover-focus";

interface CoverFocusPickerProps {
  imageUrl: string;
  /** "x% y%", or null for the default position. */
  focus: string | null | undefined;
  onChange: (focus: string) => void;
  /** The picker's heading (and what the frames are called to a screen reader). */
  label?: string;
  hint?: string;
  /** Where the photo sits without a point (and where the arrow keys start). */
  defaultPoint?: { x: number; y: number };
  /** The frames the photo is shown in: a label and a size each (only the proportions count). */
  previews?: { label: string; width: number; height: number }[];
}

const COVER_PREVIEWS = [
  { label: "Telemóvel", width: 9, height: 18 },
  { label: "Computador", width: 16, height: 10 },
];

/** Arrow keys move the point this many percent. */
const KEY_STEP = 5;
/** The largest a frame is drawn, in CSS px. */
const FRAME_WIDTH = 224;
const FRAME_HEIGHT = 240;

type Point = { x: number; y: number };

/**
 * The photo as guests will see it, in each frame that crops it: dragging it
 * there moves it, in all of them at once. What's saved is one focus point
 * (src/lib/cover-focus.ts), which a new photo gets by itself from its faces
 * (src/lib/photo-upload.ts).
 */
export default function CoverFocusPicker({
  imageUrl, focus, onChange,
  label = "Posição da foto da capa",
  hint = "Arraste a foto dentro da moldura até ficar como quer.",
  defaultPoint = DEFAULT_COVER_FOCUS,
  previews = COVER_PREVIEWS,
}: CoverFocusPickerProps) {
  const [size, setSize] = useState({ url: "", width: 0, height: 0 });
  // While dragging, the point moves here and is saved once on release.
  const [dragging, setDragging] = useState<Point | null>(null);
  const from = useRef({ clientX: 0, clientY: 0, point: defaultPoint });
  const point = dragging ?? parseCoverFocus(focus) ?? defaultPoint;

  const save = (next: Point) => onChange(toCoverFocus(next.x, next.y));

  const onKeyDown = (e: React.KeyboardEvent) => {
    const move = { ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP] }[e.key];
    if (!move) return;
    e.preventDefault();
    save({ x: point.x + move[0], y: point.y + move[1] });
  };

  const frame = (preview: { label: string; width: number; height: number }) => {
    const scale = Math.min(FRAME_WIDTH / preview.width, FRAME_HEIGHT / preview.height);
    const width = preview.width * scale, height = preview.height * scale;
    // How much of the photo is hidden each way: what there is to drag.
    const known = size.url === imageUrl && size.width > 0 && size.height > 0;
    const cover = known ? Math.max(width / size.width, height / size.height) : 0;
    const spareX = known ? size.width * cover - width : 0;
    const spareY = known ? size.height * cover - height : 0;
    const sideways = spareX > 1, upDown = spareY > 1;
    const end = () => {
      if (dragging) save(dragging);
      setDragging(null);
    };
    return (
      <div key={preview.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", maxWidth: "100%" }}>
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${label}: ${preview.label}`}
          // A 2-D point: the value is how far down it is, the text says both.
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(point.y)}
          aria-valuetext={`${Math.round(point.x)}% da esquerda, ${Math.round(point.y)}% do topo`}
          onKeyDown={onKeyDown}
          onPointerDown={(e) => {
            if (!sideways && !upDown) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            from.current = { clientX: e.clientX, clientY: e.clientY, point };
            setDragging(point);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            const { clientX, clientY, point: at } = from.current;
            // The photo follows the finger, so the point goes the other way.
            const along = (start: number, moved: number, spare: number) => spare > 1 ? Math.min(100, Math.max(0, start - (moved / spare) * 100)) : start;
            setDragging({ x: along(at.x, e.clientX - clientX, spareX), y: along(at.y, e.clientY - clientY, spareY) });
          }}
          onPointerUp={end}
          onPointerCancel={() => setDragging(null)}
          style={{
            width, maxWidth: "100%", height, overflow: "hidden", borderRadius: "0.9rem", border: "1px solid hsl(var(--border))", background: "#000", userSelect: "none",
            cursor: dragging ? "grabbing" : sideways || upDown ? "grab" : "default",
            // The page still scrolls under a finger that goes the way the photo can't.
            touchAction: upDown ? (sideways ? "none" : "pan-x") : sideways ? "pan-y" : "auto",
          }}
        >
          <img
            src={imageUrl} alt="" draggable={false}
            onLoad={(e) => setSize({ url: imageUrl, width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${point.x}% ${point.y}%`, display: "block", pointerEvents: "none" }}
          />
        </div>
        <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>{preview.label}</span>
      </div>
    );
  };

  return (
    <div className="field">
      <span className="label">{label}</span>
      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>{hint}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-end" }}>{previews.map(frame)}</div>
    </div>
  );
}
