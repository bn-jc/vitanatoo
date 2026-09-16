"use client";
import { X } from "lucide-react";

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
  if (!cropImageSrc || !cropField) return null;

  const originalSizeMB = cropOriginalFile ? (cropOriginalFile.size / (1024 * 1024)).toFixed(2) : "0";
  const targetSizeKB = cropField === "splashImage" ? 220 : 120;
  const originalSizeKB = cropOriginalFile ? (cropOriginalFile.size / 1024).toFixed(0) : "0";
  const compressionRatio = cropOriginalFile
    ? Math.max(10, Math.round((1 - targetSizeKB / parseFloat(originalSizeKB)) * 100))
    : 95;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 450, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(10px)" }}>
      <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 480, width: "100%" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700 }}>Ajustar Imagem</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.78rem", margin: 0 }}>Arraste para mover e use o slider para ampliar</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost"
            style={{ padding: "0.5rem" }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Viewport crop box */}
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", marginBottom: "1.5rem" }}>
          <div
            onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
            onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={(e) => {
              const touch = e.touches[0];
              if (touch) handleStart(touch.clientX, touch.clientY);
            }}
            onTouchMove={(e) => {
              const touch = e.touches[0];
              if (touch) handleMove(touch.clientX, touch.clientY);
            }}
            onTouchEnd={handleEnd}
            style={{
              width: "320px",
              height: cropField === "splashImage" ? "160px" : "320px",
              background: "#000",
              borderRadius: "1rem",
              overflow: "hidden",
              position: "relative",
              cursor: isDragging ? "grabbing" : "grab",
              userSelect: "none",
              border: "1px solid hsl(var(--border))"
            }}
          >
            {/* Image */}
            <img
              src={cropImageSrc}
              alt="Imagem a recortar"
              draggable={false}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                transform: `translate(-50%, -50%) translate(${cropOffset.x}px, ${cropOffset.y}px) scale(${cropScale})`,
                transformOrigin: "center center",
                maxHeight: "100%",
                maxWidth: "100%",
                objectFit: "contain",
                pointerEvents: "none"
              }}
            />

            {/* Crop shape mask guide overlay */}
            <div style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              ...(() => {
                if (cropField === "splashImage") {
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
            min="1"
            max="3"
            step="0.05"
            value={cropScale}
            onChange={(e) => setCropScale(parseFloat(e.target.value))}
            style={{ width: "100%", accentColor: "hsl(var(--p))", cursor: "pointer" }}
          />
        </div>

        {/* Compression preview info */}
        <div style={{ background: "hsl(var(--bg2))", padding: "1rem 1.25rem", borderRadius: "1rem", border: "1px solid hsl(var(--border))", marginBottom: "2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.4rem", color: "hsl(var(--fg2))" }}>
            <span>Tamanho original da foto:</span>
            <strong>{originalSizeMB} MB</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.4rem", color: "hsl(145 60% 50%)" }}>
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

        {/* Action buttons */}
        <div style={{ display: "flex", gap: "1rem" }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1, color: "white" }}
            onClick={handleCropAndUpload}
          >
            Cortar &amp; Carregar
          </button>
        </div>

      </div>
    </div>
  );
}
