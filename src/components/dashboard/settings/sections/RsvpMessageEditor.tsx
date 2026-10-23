"use client";
import React, { useState } from "react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import WhatsAppTemplatesNote from "@/components/dashboard/WhatsAppTemplatesNote";
import { DEFAULT_RSVP_CONFIRMED_TEMPLATE, DEFAULT_RSVP_DECLINED_TEMPLATE, RSVP_MESSAGE_PLACEHOLDERS } from "@/lib/rsvp-notifications";

const KINDS = {
  confirmed: { label: "Quando confirma", field: "rsvpConfirmedTemplate", fallback: DEFAULT_RSVP_CONFIRMED_TEMPLATE },
  declined: { label: "Quando recusa", field: "rsvpDeclinedTemplate", fallback: DEFAULT_RSVP_DECLINED_TEMPLATE },
} as const;
type Kind = keyof typeof KINDS;

/** The WhatsApp text a guest gets right after answering the RSVP form, one for each answer. */
export default function RsvpMessageEditor() {
  const { inv, updateInv } = useSettingsContext();
  const [kind, setKind] = useState<Kind>("confirmed");
  if (!inv) return null;
  const { field, fallback } = KINDS[kind];
  const saved = inv[field];
  const text = saved ?? fallback;
  const placeholders = kind === "confirmed" ? RSVP_MESSAGE_PLACEHOLDERS : RSVP_MESSAGE_PLACEHOLDERS.filter(p => p.token !== "{{programa}}");

  return (
    <div className="field">
      <div style={{ marginBottom: "0.75rem" }}>
        <WhatsAppTemplatesNote>
          O WhatsApp envia os modelos aprovados pela Meta (confirmação, com o cartão, e recusa). Este texto não se aplica ao WhatsApp.
        </WhatsAppTemplatesNote>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
        <label className="label" htmlFor="rsvp-message-template" style={{ margin: 0 }}>Texto da mensagem</label>
        {saved != null && (
          <button type="button" onClick={() => updateInv({ [field]: null })} style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}>
            ↺ Restaurar padrão
          </button>
        )}
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", margin: "0.5rem 0 0.75rem" }}>
        {(Object.keys(KINDS) as Kind[]).map(k => {
          const isActive = k === kind;
          return (
            <button key={k} type="button" aria-pressed={isActive} onClick={() => setKind(k)}
              style={{
                padding: "0.4rem 0.8rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer",
                border: isActive ? "1.5px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                background: isActive ? "hsl(var(--p)/0.08)" : "hsl(var(--card))",
                color: isActive ? "hsl(var(--p))" : "hsl(var(--fg))",
              }}>
              {KINDS[k].label}
            </button>
          );
        })}
      </div>
      <textarea id="rsvp-message-template" className="input" rows={6} style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical" }} value={text} onChange={(e) => updateInv({ [field]: e.target.value })} />
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
        <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
        {placeholders.map(({ token, label }) => (
          <button key={token} type="button" className="btn btn-ghost" title={label} style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }} onClick={() => updateInv({ [field]: `${text} ${token}` })}>
            {token}
          </button>
        ))}
      </div>
      <p className="settings-hint" style={{ lineHeight: 1.6 }}>
        {placeholders.map((p) => `${p.token} — ${p.label}`).join(" · ")}. Use *texto* para negrito no WhatsApp. Com o cartão de confirmação ligado, este texto vai como legenda da imagem.
      </p>
    </div>
  );
}
