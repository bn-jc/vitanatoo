"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { Loader2, X, ZoomIn, ZoomOut } from "lucide-react";
import type { PhotoCrop } from "@/hooks/settings/useImageUpload";
import { PORTRAIT_BOX, cropFrame, placeInFrame, previewFit } from "@/lib/crop-frame";
import { MAX_ZOOM } from "@/lib/photo-framing";
import { useDialogA11y } from "@/hooks/useDialogA11y";

const onResize = (changed: () => void) => {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
};

/** The photo's shape on the invitation, drawn over the square. */
const SHAPE_OUTLINE: Record<string, React.CSSProperties> = {
  circle: { borderRadius: "50%" },
  arch: { borderTopLeftRadius: "5rem", borderTopRightRadius: "5rem" },
  squircle: { borderRadius: "2rem" },
  polaroid: { borderBottomWidth: "24px" },
  diamond: { transform: "scale(0.707) rotate(45deg)" },
};

/** Arrow keys move the photo this many px. */
const KEY_STEP = 12;

interface ImageCropModalProps {
  crop: PhotoCrop;
  photoShape: string | undefined;
  uploading: boolean;
  progress: number | null;
  onMove: (scale: number, offset: { x: number; y: number }) => void;
  onSave: () => void;
  onClose: () => void;
}

/**
 * Cuts one of the couple's photos to its square. It opens already framed on
 * the face; dragging moves the photo, two fingers or the slider zoom it. It
 * never grows past the screen: the title and the buttons stay in view and only
 * what's between them scrolls, with the box shrunk to fit a small phone.
 */
export default function ImageCropModal({ crop, photoShape, uploading, progress, onMove, onSave, onClose }: ImageCropModalProps) {
  const { field, img, framing, scale, offset } = crop;
  const dialogRef = useRef<HTMLDivElement>(null);
  // Not closable mid-upload: the photo would still arrive after "Cancelar".
  useDialogA11y(dialogRef, true, () => { if (!uploading) onClose(); });
  const screenWidth = useSyncExternalStore(onResize, () => window.innerWidth, () => 0);
  const screenHeight = useSyncExternalStore(onResize, () => window.innerHeight, () => 0);
  const [dragging, setDragging] = useState(false);
  // The fingers on the photo, and where the photo was when the last one landed or left.
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef({ x: 0, y: 0, distance: 0, scale: 1, offset: { x: 0, y: 0 } });

  const frame = cropFrame(field, img.naturalWidth, img.naturalHeight);
  const padding = screenWidth < 480 ? 20 : 32;
  // The box as drawn; drags are turned back into the full-size box's px.
  const fit = previewFit(frame, Math.min(440, screenWidth - 32) - 2 * padding - 2, screenHeight * 0.5);
  const box = PORTRAIT_BOX * fit;
  const placed = placeInFrame(img.naturalWidth, img.naturalHeight, box, box, scale, offset, fit);

  const touch = () => {
    const [a, b = a] = [...fingers.current.values()];
    return { x: (a.x + b.x) / 2 / fit, y: (a.y + b.y) / 2 / fit, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const restart = () => {
    if (fingers.current.size) start.current = { ...touch(), scale, offset };
    setDragging(fingers.current.size > 0);
  };
  const release = (e: React.PointerEvent) => {
    if (fingers.current.delete(e.pointerId)) restart();
  };
  const move = (e: React.PointerEvent) => {
    if (uploading || !fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = touch(), from = start.current;
    const zoom = from.distance && now.distance ? Math.min(MAX_ZOOM, Math.max(1, from.scale * (now.distance / from.distance))) : from.scale;
    const grown = zoom / from.scale;
    onMove(zoom, { x: from.offset.x * grown + now.x - from.x, y: from.offset.y * grown + now.y - from.y });
  };
  const nudge = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || uploading) return;
    e.preventDefault();
    onMove(scale, { x: offset.x + step[0] * KEY_STEP, y: offset.y + step[1] * KEY_STEP });
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 450, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.75)" }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="image-crop-title" tabIndex={-1} className="modal-container anim-up" style={{ outline: "none", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", maxWidth: 440, width: "100%", maxHeight: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexShrink: 0, padding: `${padding}px ${padding}px 1rem` }}>
          <div>
            <h3 id="image-crop-title" style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700 }}>Ajustar foto</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem", lineHeight: 1.45, margin: "0.15rem 0 0" }}>Arraste a foto para a mover. Afaste dois dedos para ampliar.</p>
          </div>
          <button type="button" onClick={onClose} disabled={uploading} aria-label="Fechar" className="btn btn-ghost" style={{ padding: "0.5rem", width: 44, flexShrink: 0 }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: `4px ${padding}px 0` }}>
          <div
            data-autofocus
            tabIndex={0}
            role="group"
            aria-label="Foto: use as setas para a mover"
            onKeyDown={nudge}
            onPointerDown={(e) => {
              if (uploading) return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              restart();
            }}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
            style={{ touchAction: "none", width: box, height: box, margin: "0 auto", background: "#000", borderRadius: "1rem", overflow: "hidden", position: "relative", cursor: dragging ? "grabbing" : "grab", userSelect: "none" }}
          >
            {/* Placed exactly as it will be cut (see crop-frame.ts). */}
            <img
              src={img.src} alt="" draggable={false}
              style={{ position: "absolute", left: placed.x, top: placed.y, width: placed.width, height: placed.height, maxWidth: "none", pointerEvents: "none" }}
            />
            <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", border: "2px solid rgba(255,255,255,0.85)", boxShadow: "0 0 0 999px rgba(0,0,0,0.35)", ...SHAPE_OUTLINE[photoShape ?? ""] }} />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", margin: "1rem 0 0", color: "hsl(var(--fg2))" }}>
            <ZoomOut size={18} aria-hidden="true" />
            <input
              type="range" aria-label="Ampliar a foto" min="1" max={MAX_ZOOM} step="0.05" value={scale} disabled={uploading}
              onChange={(e) => { const next = parseFloat(e.target.value); onMove(next, { x: offset.x * (next / scale), y: offset.y * (next / scale) }); }}
              style={{ flex: 1, minWidth: 0, height: 32, accentColor: "hsl(var(--p))", cursor: "pointer" }}
            />
            <ZoomIn size={18} aria-hidden="true" />
          </div>
          <p role="status" style={{ minHeight: "1.4em", margin: "0.25rem 0 0", textAlign: "center", fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>{framing ? "A centrar no rosto…" : ""}</p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexShrink: 0, padding: `0.75rem ${padding}px ${padding}px` }}>
          <button type="button" className="btn btn-ghost" style={{ flex: "1 1 auto", padding: "0.9rem 0.75rem" }} disabled={uploading} onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn-primary" style={{ flex: "1 1 auto", padding: "0.9rem 0.75rem", color: "white" }} disabled={uploading} onClick={onSave}>
            {uploading ? <><Loader2 size={18} className="spin" /> A carregar{progress ? ` ${progress}%` : "…"}</> : "Usar esta foto"}
          </button>
        </div>
      </div>
    </div>
  );
}
