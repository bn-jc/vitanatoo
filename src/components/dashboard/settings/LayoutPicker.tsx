"use client";
import React from "react";
import { LAYOUTS, type InviteLayout } from "@/lib/layouts";

interface LayoutPickerProps {
  /** Invitation.layout: "centered"/unset means "follow the template". */
  value: string | null | undefined;
  templateLayout: InviteLayout;
  onChange: (layout: 'centered' | InviteLayout) => void;
  primaryColor: string;
  /** Offers the layouts made only for birthdays. */
  birthday?: boolean;
}

/**
 * Picks the invitation's page layout (src/lib/layouts.ts). The first option
 * follows the template — stored as "centered", the column's legacy default —
 * so switching templates later also switches the layout unless the couple
 * picked one explicitly.
 */
export default function LayoutPicker({ value, templateLayout, onChange, primaryColor, birthday = false }: LayoutPickerProps) {
  const offered = (l: (typeof LAYOUTS)[number]) => (birthday ? !l.weddingOnly : !l.birthdayOnly);
  const explicit = LAYOUTS.some((l) => l.id === value && offered(l)) ? value : null;
  const templateLabel = LAYOUTS.find((l) => l.id === templateLayout)?.label ?? templateLayout;
  const options: { id: 'centered' | InviteLayout; label: string; description: string }[] = [
    { id: 'centered', label: 'Do modelo', description: `Usa o layout do modelo escolhido (${templateLabel})` },
    ...LAYOUTS.filter(offered).map((l) => (birthday && l.birthdayDescription ? { ...l, description: l.birthdayDescription } : l)),
  ];

  return (
    <div role="radiogroup" aria-label="Disposição da página" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "0.75rem" }}>
      {options.map((o) => {
        const selected = o.id === 'centered' ? explicit === null : explicit === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.id)}
            style={{
              textAlign: "left",
              padding: "0.85rem 1rem",
              borderRadius: "0.85rem",
              border: `2px solid ${selected ? primaryColor : "hsl(var(--border))"}`,
              background: selected ? `${primaryColor}12` : "hsl(var(--card))",
              color: "hsl(var(--fg))",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.25rem" }}>{o.label}</div>
            <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>{o.description}</div>
          </button>
        );
      })}
    </div>
  );
}
