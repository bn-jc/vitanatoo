"use client";
import React, { useState } from "react";
import type { Invitation } from "@/lib/invitations";
import { resolveRsvpCardStyle, type RsvpCardStyle } from "@/lib/rsvp-card";

const OPTIONS: { value: RsvpCardStyle; label: string; desc: string }[] = [
  { value: "framed", label: "Moldura", desc: "A vossa foto no formato das fotos do casal" },
  { value: "photo", label: "Foto inteira", desc: "A foto de capa ocupa o cartão todo" },
  { value: "none", label: "Só texto", desc: "Sem imagem, apenas a mensagem" },
];

interface RsvpCardPickerProps {
  inv: Invitation;
  updateInv: (patch: Partial<Invitation>) => void;
}

/**
 * Settings > Geral > RSVP: which card (src/lib/rsvp-card.ts) goes with the
 * WhatsApp a guest gets when they confirm, plus an on-demand preview for a
 * sample guest (GET /api/invitations/[id]/rsvp-card).
 */
export default function RsvpCardPicker({ inv, updateInv }: RsvpCardPickerProps) {
  const style = resolveRsvpCardStyle(inv.rsvpCardStyle);
  // Bumped on every "Ver"/"Atualizar" so the image is re-requested after
  // other settings (photo, colours, programme) have been autosaved.
  const [previewVersion, setPreviewVersion] = useState<number | null>(null);
  const [previewState, setPreviewState] = useState<"loading" | "ready" | "error">("loading");

  const showPreview = () => {
    setPreviewState("loading");
    setPreviewVersion(v => (v ?? 0) + 1);
  };

  return (
    <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid hsl(var(--border))" }}>
      <label className="label" style={{ marginBottom: "0.2rem" }}>Cartão de confirmação</label>
      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
        Quando o convidado confirma, recebe no WhatsApp uma imagem com o nome dele, a vossa foto, a data e o programa.
      </p>
      <div role="radiogroup" aria-label="Cartão de confirmação" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(8rem, 1fr))", gap: "0.5rem" }}>
        {OPTIONS.map(o => {
          const selected = style === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                updateInv({ rsvpCardStyle: o.value });
                if (previewVersion !== null && o.value !== "none") showPreview();
              }}
              style={{
                padding: "0.75rem",
                borderRadius: "0.75rem",
                textAlign: "left",
                cursor: "pointer",
                border: selected ? "2px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                background: selected ? "hsl(var(--p) / 0.08)" : "hsl(var(--card2))",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{o.label}</div>
              <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))" }}>{o.desc}</div>
            </button>
          );
        })}
      </div>

      {style !== "none" && (
        <div style={{ marginTop: "0.75rem" }}>
          <button
            type="button"
            onClick={showPreview}
            style={{ background: "transparent", border: "none", color: "hsl(var(--p))", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline" }}
          >
            {previewVersion === null ? "Ver pré-visualização" : "Atualizar pré-visualização"}
          </button>
          {previewVersion !== null && (
            <div style={{ marginTop: "0.75rem", maxWidth: 320 }}>
              {previewState === "loading" && (
                <p role="status" style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>A gerar o cartão…</p>
              )}
              {previewState === "error" && (
                <p role="status" style={{ fontSize: "0.75rem", color: "hsl(var(--error))" }}>Não foi possível gerar a pré-visualização.</p>
              )}
              <img
                key={previewVersion}
                src={`/api/invitations/${inv.id}/rsvp-card?style=${style}&v=${previewVersion}`}
                alt="Pré-visualização do cartão de confirmação"
                onLoad={() => setPreviewState("ready")}
                onError={() => setPreviewState("error")}
                style={{ width: "100%", height: "auto", borderRadius: "0.75rem", border: "1px solid hsl(var(--border))", display: previewState === "ready" ? "block" : "none" }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
