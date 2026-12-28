"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { cropFrame, placeInFrame, previewFit } from "@/lib/crop-frame";
import { useDialogA11y } from "@/hooks/useDialogA11y";

const onResize = (changed: () => void) => {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
};

/**
 * Every photo in Settings goes through here before it's uploaded. It never
 * grows past the screen: the title and the buttons stay in view and only what's
 * between them scrolls, with the preview box shrunk to fit a small phone.
 */
interface ImageCropModalProps {
  cropImageSrc: string | null;
  cropField: string | null;
  cropOriginalFile: File | null;
  cropScale: number;
  setCropScale: (scale: number) => void;
  cropOffset: { x: number; y: number };
  isDragging: boolean;
  photoShape: string | undefined;
  handleStart: (x: number, y: number) => void;
  handleMove: (x: number, y: number) => void;
  handleEnd: () => void;
  handleCropAndUpload: () => void;
  onClose: () => void;
}

export default function ImageCropModal({
  cropImageSrc,
  cropField,
  cropOriginalFile,
  cropScale,
  setCropScale,
  cropOffset,
  isDragging,
  photoShape,
  handleStart,
  handleMove,
  handleEnd,
  handleCropAndUpload,
  onClose,
}: ImageCropModalProps) {
  // The photo's own size, once loaded: the cover's box takes its shape.
  const [natural, setNatural] = useState({ src: "", width: 0, height: 0 });
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, !!(cropImageSrc && cropField), onClose);
  const screenWidth = useSyncExternalStore(onResize, () => window.innerWidth, () => 0);
  const screenHeight = useSyncExternalStore(onResize, () => window.innerHeight, () => 0);
  if (!cropImageSrc || !cropField) return null;

  const loaded = natural.src === cropImageSrc;
  const frame = cropFrame(cropField, loaded ? natural.width : 0, loaded ? natural.height : 0);
  const padding = screenWidth < 480 ? 20 : 40;
  // The box as drawn; drags are turned back into the full-size box's px, which
  // is what the upload (useImageUpload) works in.
  const fit = previewFit(frame, Math.min(480, screenWidth - 32) - 2 * padding - 2, screenHeight * 0.45);
  const boxWidth = frame.boxWidth * fit;
  const boxHeight = frame.boxHeight * fit;
  const placed = loaded
    ? placeInFrame(natural.width, natural.height, boxWidth, boxHeight, cropScale, cropOffset, fit)
    : null;

  const originalSizeMB = cropOriginalFile ? (cropOriginalFile.size / (1024 * 1024)).toFixed(2) : "0";
  const keepsShape = cropField === "splashImage" || cropField === "gallery";
  const targetSizeKB = keepsShape ? 300 : 120;
  const originalSizeKB = cropOriginalFile ? (cropOriginalFile.size / 1024).toFixed(0) : "0";
  const compressionRatio = cropOriginalFile
    ? Math.max(10, Math.round((1 - targetSizeKB / parseFloat(originalSizeKB)) * 100))
    : 95;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 450, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(10px)" }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="image-crop-title" tabIndex={-1} className="modal-container anim-up" style={{ outline: "none", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", maxWidth: 480, width: "100%", maxHeight: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0, padding: `${padding}px ${padding}px 1rem` }}>
          <div>
            <h3 id="image-crop-title" style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700 }}>Ajustar Imagem</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.78rem", margin: 0 }}>Arraste para mover e use o slider para ampliar</p>
            {keepsShape && (
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.78rem", margin: "0.35rem 0 0" }}>
                {cropField === "splashImage"
                  ? "A capa fica com o formato da sua foto; no convite, ajusta-se ao ecrã de cada convidado."
                  : "A foto fica com o seu formato; a galeria mostra-a inteira ao ampliar."}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="btn btn-ghost"
            style={{ padding: "0.5rem", width: 44, flexShrink: 0 }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: `0 ${padding}px` }}>
        {/* Viewport crop box */}
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", marginBottom: "1.5rem" }}>
          <div
            onMouseDown={(e) => handleStart(e.clientX / fit, e.clientY / fit)}
            onMouseMove={(e) => handleMove(e.clientX / fit, e.clientY / fit)}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={(e) => {
              const touch = e.touches[0];
              if (touch) handleStart(touch.clientX / fit, touch.clientY / fit);
            }}
            onTouchMove={(e) => {
              const touch = e.touches[0];
              if (touch) handleMove(touch.clientX / fit, touch.clientY / fit);
            }}
            onTouchEnd={handleEnd}
            onTouchCancel={handleEnd}
            style={{
              touchAction: "none",
              width: `${boxWidth}px`,
              height: `${boxHeight}px`,
              background: "#000",
              borderRadius: "1rem",
              overflow: "hidden",
              position: "relative",
              cursor: isDragging ? "grabbing" : "grab",
              userSelect: "none",
              border: "1px solid hsl(var(--border))"
            }}
          >
            {/* Image, placed exactly as it will be cut (see crop-frame.ts) */}
            <img
              src={cropImageSrc}
              alt="Imagem a recortar"
              draggable={false}
              onLoad={(e) => setNatural({ src: cropImageSrc, width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
              style={{
                position: "absolute",
                left: placed ? `${placed.x}px` : 0,
                top: placed ? `${placed.y}px` : 0,
                width: placed ? `${placed.width}px` : "100%",
                height: placed ? `${placed.height}px` : "100%",
                maxWidth: "none",
                objectFit: "cover",
                pointerEvents: "none"
              }}
            />

            {/* Crop shape mask guide overlay */}
            <div style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              ...(() => {
                if (keepsShape) {
                  return { border: "2px dashed hsl(var(--p))" };
                }
                switch (photoShape) {
                  case "circle":
                    return { borderRadius: "50%", border: "2px dashed hsl(var(--p))" };
                  case "arch":
                    return { borderTopLeftRadius: "5rem", borderTopRightRadius: "5rem", border: "2px dashed hsl(var(--p))" };
                  case "squircle":
                    return { borderRadius: "2rem", border: "2px dashed hsl(var(--p))" };
                  case "polaroid":
                    return { border: "2px dashed hsl(var(--p))", borderBottomWidth: "24px" };
                  case "diamond":
                    return { border: "2px dashed hsl(var(--p))", transform: "scale(0.707) rotate(45deg)" };
                  default:
                    return { border: "2px dashed hsl(var(--p))" };
                }
              })()
            }} />
          </div>
        </div>

        {/* Slider zoom */}
        <div className="field" style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="label">Zoom / Ampliação</span>
            <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(var(--p))" }}>{cropScale.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            aria-label="Ampliar a imagem"
            min="1"
            max="3"
            step="0.05"
            value={cropScale}
            onChange={(e) => setCropScale(parseFloat(e.target.value))}
            style={{ width: "100%", accentColor: "hsl(var(--p))", cursor: "pointer" }}
          />
        </div>

        {/* Compression preview info */}
        <div style={{ background: "hsl(var(--bg2))", padding: "1rem 1.25rem", borderRadius: "1rem", border: "1px solid hsl(var(--border))" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.4rem", color: "hsl(var(--fg2))" }}>
            <span>Tamanho original da foto:</span>
            <strong>{originalSizeMB} MB</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.4rem", color: "hsl(var(--ok))" }}>
            <span>Tamanho recortado &amp; otimizado:</span>
            <strong>~{targetSizeKB} KB</strong>
          </div>
          <div style={{ height: 4, background: "hsl(var(--border))", borderRadius: 2, overflow: "hidden", margin: "0.5rem 0" }}>
            <div style={{ height: "100%", width: `${compressionRatio}%`, background: "hsl(145 60% 50%)" }} />
          </div>
          <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", textAlign: "right" }}>
            Poupança estimada de <strong>{compressionRatio}%</strong> no carregamento!
          </div>
        </div>

        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: "0.75rem", flexShrink: 0, padding: `1rem ${padding}px ${padding}px` }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: "1 1 auto", padding: "0.9rem 0.75rem" }}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: "1 1 auto", padding: "0.9rem 0.75rem", color: "white" }}
            onClick={handleCropAndUpload}
          >
            Cortar &amp; Carregar
          </button>
        </div>

      </div>
    </div>
  );
}
