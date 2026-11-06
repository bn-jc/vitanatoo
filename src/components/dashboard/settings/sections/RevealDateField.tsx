"use client";
import React from "react";
import { formatDate } from "@/lib/date-utils";

/** "Mostrar a partir de" date for a part that can stay hidden until a day (tables, gifts). */
export default function RevealDateField({ value, onChange, laterText, nowText, clearTitle }: {
  value: string | null | undefined;
  onChange: (v: string) => void;
  laterText: (formattedDate: string) => string;
  nowText: string;
  clearTitle: string;
}) {
  return (
    <div className="field">
      <label htmlFor="reveal-date-field-mostrar-a-partir-de" className="label">Mostrar a partir de</label>
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
        <input id="reveal-date-field-mostrar-a-partir-de" type="date" className="input" style={{ flex: 1, minWidth: 0 }} value={value?.split("T")[0] || ""} onChange={(e) => onChange(e.target.value)} />
        {value && (
          <button type="button" className="btn btn-ghost" style={{ padding: "0.6rem 1rem", fontSize: "0.8rem", color: "hsl(var(--error))", flexShrink: 0 }} onClick={() => onChange("")} title={clearTitle}>
            Remover data
          </button>
        )}
      </div>
      <p className="settings-hint">{value ? laterText(formatDate(value)) : nowText}</p>
    </div>
  );
}
