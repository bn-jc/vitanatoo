"use client";
import React from "react";
import { AlertTriangle } from "lucide-react";

/** On a photo in Settings too small to look sharp in the invitation
 * (isLowResPhoto): ask the couple to upload it again. Positioned by the
 * caller, over a corner of the photo. */
export default function LowResBadge({ style }: { style?: React.CSSProperties }) {
  return (
    <span
      data-testid="low-res-badge"
      title="Esta foto tem pouca resolução e pode ficar desfocada no convite. Carregue-a de novo, no tamanho original, para ficar nítida."
      style={{
        position: "absolute",
        display: "inline-flex",
        alignItems: "center",
        gap: "0.25rem",
        padding: "0.2rem 0.5rem",
        borderRadius: "1rem",
        background: "hsl(38 92% 50%)",
        color: "#1f1400",
        fontSize: "0.68rem",
        fontWeight: 700,
        whiteSpace: "nowrap",
        pointerEvents: "none",
        ...style,
      }}
    >
      <AlertTriangle size={11} aria-hidden="true" /> Pouca resolução
    </span>
  );
}
