"use client";
import React from "react";
import type { Invitation } from "@/lib/invitations";
import { formatCoupleFirstNames, isNameOrder, type NameOrder } from "@/lib/couple-names";

interface NameOrderPickerProps {
  inv: Invitation;
  updateInv: (patch: Partial<Invitation>) => void;
}

/**
 * Settings > Geral > Informações Básicas: who's named first wherever the app
 * writes "A & B" (src/lib/couple-names.ts). Each option shows the couple's own
 * names in that order. An invitation that hasn't chosen yet shows the groom
 * first selected, since that's what its title and messages already use.
 */
export default function NameOrderPicker({ inv, updateInv }: NameOrderPickerProps) {
  const current: NameOrder = isNameOrder(inv.nameOrder) ? inv.nameOrder : "groom-first";
  const options: { value: NameOrder; label: string }[] = [
    { value: "groom-first", label: formatCoupleFirstNames({ groomName: inv.groomName || "Noivo", brideName: inv.brideName || "Noiva", nameOrder: "groom-first" }) },
    { value: "bride-first", label: formatCoupleFirstNames({ groomName: inv.groomName || "Noivo", brideName: inv.brideName || "Noiva", nameOrder: "bride-first" }) },
  ];

  return (
    <div>
      <div id="name-order-label" className="label">Ordem dos nomes</div>
      <div role="radiogroup" aria-labelledby="name-order-label" style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.35rem", padding: "0.25rem", borderRadius: "999px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card2))", maxWidth: "100%" }}>
        {options.map(o => {
          const selected = current === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => updateInv({ nameOrder: o.value })}
              style={{
                padding: "0.35rem 1rem",
                borderRadius: "999px",
                border: "none",
                cursor: "pointer",
                fontSize: "0.85rem",
                fontWeight: 700,
                overflowWrap: "anywhere",
                background: selected ? "hsl(var(--p-fill))" : "transparent",
                color: selected ? "#fff" : "hsl(var(--fg2))",
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <p style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.35rem" }}>
        Só muda os textos: o título do convite (separador do navegador e pré-visualização do link no WhatsApp), os nomes escritos no convite e as mensagens aos convidados. As fotos e os nomes dos pais ficam onde estão.
      </p>
    </div>
  );
}
