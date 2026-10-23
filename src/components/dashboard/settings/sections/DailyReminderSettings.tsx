"use client";
import React from "react";
import { Heart, Plus, Trash2 } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import { DEFAULT_COUNTDOWN_TEMPLATE, COUNTDOWN_MESSAGE_PLACEHOLDERS } from "@/lib/countdown-notifications";
import { useInstance } from "@/lib/InstanceContext";

/** The daily countdown WhatsApp to the couple themselves (not to guests).
 * Hidden when WhatsApp goes through Meta's Cloud API: there's no approved
 * template for it, so it isn't sent (POST /api/cron/countdown). */
export default function DailyReminderSettings() {
  const { inv, updateInv } = useSettingsContext();
  const { whatsAppTemplates } = useInstance();
  if (!inv || whatsAppTemplates) return null;
  const phones = inv.countdownRecipientPhones.filter((p) => p.trim()).length;
  return (
    <SettingsSection
      id="daily-reminder" icon={<Heart size={18} />} title="Contagem diária para vocês os dois"
      summary={phones ? `Para ${phones} ${phones === 1 ? "número" : "números"}, todos os dias até ao casamento.` : "Todos os dias, uma pequena mensagem com quanto falta — só para o casal."}
      enabled={!!inv.countdownReminderEnabled} onToggle={(v) => updateInv({ countdownReminderEnabled: v })}
    >
            <div className="field" style={{ margin: 0 }}>
              <label className="label">Números para receber o lembrete</label>
              <div style={{ display: "grid", gap: "0.6rem" }}>
                {inv.countdownRecipientPhones.map((phone, i) => (
                  <div key={i} style={{ display: "flex", gap: "0.5rem" }}>
                    <input
                      type="tel"
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Ex: 841234567"
                      value={phone}
                      onChange={e => {
                        const next = [...inv.countdownRecipientPhones];
                        next[i] = e.target.value;
                        updateInv({ countdownRecipientPhones: next });
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: "0.6rem", color: "hsl(var(--error))" }}
                      onClick={() => updateInv({ countdownRecipientPhones: inv.countdownRecipientPhones.filter((_, idx) => idx !== i) })}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ border: "2px dashed hsl(var(--border))", borderRadius: "1rem", padding: "0.75rem" }}
                  onClick={() => updateInv({ countdownRecipientPhones: [...inv.countdownRecipientPhones, ""] })}
                >
                  <Plus size={16} /> Adicionar Número
                </button>
              </div>
              <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                Normalmente o seu número e o do seu par. Requer o WhatsApp configurado no servidor.
                Se um convite ou uma confirmação não chegar a um convidado pelo WhatsApp, a mensagem vem para estes números, para a reencaminharem.
              </p>
            </div>

            <div className="field" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <label className="label" style={{ margin: 0 }}>Mensagem</label>
                {inv.countdownReminderTemplate != null && (
                  <button
                    type="button"
                    onClick={() => updateInv({ countdownReminderTemplate: null })}
                    style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}
                  >
                    ↺ Restaurar padrão
                  </button>
                )}
              </div>
              <textarea
                className="input"
                rows={4}
                style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
                value={inv.countdownReminderTemplate ?? DEFAULT_COUNTDOWN_TEMPLATE}
                onChange={e => updateInv({ countdownReminderTemplate: e.target.value })}
              />
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
                <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
                {COUNTDOWN_MESSAGE_PLACEHOLDERS.map(({ token, label }) => (
                  <button
                    key={token}
                    type="button"
                    className="btn btn-ghost"
                    title={label}
                    style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
                    onClick={() => updateInv({ countdownReminderTemplate: `${inv.countdownReminderTemplate ?? DEFAULT_COUNTDOWN_TEMPLATE} ${token}` })}
                  >
                    {token}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                O padrão foi escrito para soar como se fosse enviado por si — sinta-se à vontade para o reescrever à sua maneira.
              </p>
            </div>
    </SettingsSection>
  );
}
