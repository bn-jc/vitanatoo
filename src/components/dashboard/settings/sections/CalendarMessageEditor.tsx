"use client";
import React from "react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { isBirthday } from "@/lib/invitation-types";
import { CALENDAR_MESSAGE_PLACEHOLDERS, calendarMessageVariants, defaultCalendarMessage } from "@/lib/date-utils";

/** The text that goes into the calendar event when a guest adds the wedding after confirming. */
export default function CalendarMessageEditor() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const text = inv.calendarMessage ?? defaultCalendarMessage(inv);
  const placeholders = CALENDAR_MESSAGE_PLACEHOLDERS.map((p) => p.token === "{{casal}}" && isBirthday(inv) ? { ...p, label: "Nome de quem faz anos" } : p);
  return (
    <div className="field" style={{ paddingTop: "1.1rem", borderTop: "1px solid hsl(var(--border))" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
        <label className="label" style={{ margin: 0 }}>Texto no calendário do convidado</label>
        {inv.calendarMessage != null && (
          <button type="button" onClick={() => updateInv({ calendarMessage: null })} style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}>
            ↺ Restaurar padrão
          </button>
        )}
      </div>
      <p className="settings-hint" style={{ marginBottom: "0.75rem" }}>Vai no evento quando um convidado adiciona {isBirthday(inv) ? "a festa" : "o casamento"} ao Google Calendar, Apple ou Outlook, depois de confirmar.</p>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.75rem" }}>
        <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Estilo:</span>
        {calendarMessageVariants(inv).map((variant) => {
          const isActive = text === variant.template;
          return (
            <button key={variant.id} type="button" title={variant.description} aria-pressed={isActive} onClick={() => updateInv({ calendarMessage: variant.template })}
              style={{
                padding: "0.4rem 0.8rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer",
                border: isActive ? "1.5px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                background: isActive ? "hsl(var(--p)/0.08)" : "hsl(var(--card))",
                color: isActive ? "hsl(var(--p))" : "hsl(var(--fg))",
                display: "flex", alignItems: "center", gap: "0.35rem",
              }}>
              <span>{variant.icon}</span> <span>{variant.label}</span>
            </button>
          );
        })}
      </div>
      <textarea className="input" rows={8} style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical" }} value={text} onChange={(e) => updateInv({ calendarMessage: e.target.value })} />
      {!text.includes("{{link}}") && (
        <div style={{ padding: "0.6rem 0.9rem", borderRadius: "0.75rem", background: "hsl(45 90% 50%/0.1)", border: "1px solid hsl(45 90% 50%/0.3)", color: "hsl(45 90% 32%)", fontSize: "0.78rem", fontWeight: 600, marginTop: "0.75rem" }}>
          💡 Sem {"{{link}}"}, o convidado não terá como voltar ao convite a partir do calendário.
        </div>
      )}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
        <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
        {placeholders.map(({ token, label }) => (
          <button key={token} type="button" className="btn btn-ghost" title={label} style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }} onClick={() => updateInv({ calendarMessage: `${text} ${token}` })}>
            {token}
          </button>
        ))}
      </div>
      <p className="settings-hint" style={{ lineHeight: 1.6 }}>
        {placeholders.map((p) => `${p.token} — ${p.label}`).join(" · ")}. {"{{convidados}}"} e {"{{programa}}"} desaparecem sozinhos quando não há dados — mantenha-os em linhas próprias.
      </p>
    </div>
  );
}
