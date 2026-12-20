"use client";
import { photoProgress, type PhotoItem } from "./wizard-photos";

/** How far the photos are, as a bar, the next thing to do and a checklist. */
export default function PhotoProgressCard({ photos }: { photos: PhotoItem[] }) {
  const { uploadedCount, hasSplash, hasBride, hasGroom, progressPct, nextStepIcon, nextStepMsg } = photoProgress(photos);
  return (
      <div style={{
        background: "hsl(var(--card))",
        border: "1px solid hsl(var(--border))",
        padding: "1.5rem",
        borderRadius: "1.5rem",
        fontSize: "0.9rem",
        color: "hsl(var(--fg))",
        lineHeight: 1.5,
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        marginBottom: "1.5rem",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ fontWeight: 800, color: "hsl(var(--p))", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <span>📸 Progresso das Fotos:</span>
          </div>
          <div style={{ fontSize: "0.85rem", fontWeight: 700, color: progressPct === 100 ? "hsl(var(--ok))" : "hsl(var(--fg2))" }}>
            {progressPct}% Concluído
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ width: "100%", height: "8px", borderRadius: "999px", background: "hsl(var(--border))", overflow: "hidden", position: "relative" }}>
          <div style={{
            height: "100%",
            width: `${progressPct}%`,
            background: progressPct === 100 ? "hsl(145 60% 50%)" : "linear-gradient(90deg, hsl(var(--p)), hsl(var(--s)))",
            borderRadius: "999px",
            transition: "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
            boxShadow: progressPct === 100 ? "0 0 10px hsl(145 60% 50% / 0.5)" : "none"
          }} />
        </div>

        {/* Tracker guidance message */}
        <div style={{
          background: progressPct === 100 ? "hsl(145 60% 50% / 0.08)" : "hsl(var(--bg2))",
          borderLeft: `4px solid ${progressPct === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))"}`,
          padding: "0.85rem 1.15rem",
          borderRadius: "0.5rem",
          fontSize: "0.88rem",
          fontWeight: 500,
          color: "hsl(var(--fg))",
          display: "flex",
          alignItems: "flex-start",
          gap: "0.5rem"
        }}>
          <span style={{ fontSize: "1.1rem", lineHeight: 1 }}>{nextStepIcon}</span>
          <div>{nextStepMsg}</div>
        </div>

        {/* Photo Checklist */}
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
          {[
            { id: "uploads", label: `Mínimo de 4 Fotos (${uploadedCount}/4)`, done: uploadedCount >= 4 },
            { id: "splash", label: "Foto da Capa", done: hasSplash },
            { id: "bride", label: "Foto da Noiva", done: hasBride },
            { id: "groom", label: "Foto do Noivo", done: hasGroom }
          ].map(item => (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: item.done ? "hsl(var(--ok))" : "hsl(var(--fg2))",
                background: item.done ? "hsl(145 60% 50% / 0.08)" : "hsl(var(--card2))",
                border: `1px solid ${item.done ? "hsl(145 60% 50% / 0.2)" : "hsl(var(--border))"}`,
                padding: "0.35rem 0.75rem",
                borderRadius: "999px",
                transition: "all 0.2s"
              }}
            >
              <span style={{
                width: "12px",
                height: "12px",
                borderRadius: "50%",
                background: item.done ? "hsl(145 60% 50%)" : "transparent",
                border: `1.5px solid ${item.done ? "hsl(145 60% 50%)" : "hsl(var(--fg2)/0.4)"}`,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontSize: "8px",
                fontWeight: 900
              }}>
                {item.done && "✓"}
              </span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
  );
}
