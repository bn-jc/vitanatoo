"use client";
import { Gift } from "lucide-react";
import type { Invitation } from "@/lib/invitations";
import Toggle from "@/components/ui/Toggle";
import {
  DEFAULT_THANK_YOU_TEMPLATE,
  THANK_YOU_AUDIENCES,
  THANK_YOU_AUDIENCE_LABELS,
  THANK_YOU_DEFAULT_AUDIENCE,
  THANK_YOU_DEFAULT_DAYS_AFTER,
  THANK_YOU_GRACE_DAYS,
  THANK_YOU_MESSAGE_PLACEHOLDERS,
  getThankYouState,
} from "@/lib/thank-you-notifications";

const DAYS_AFTER_OPTIONS = [0, 1, 2, 3, 5, 7, 14, 30];

function daysAfterLabel(days: number): string {
  if (days === 0) return "No próprio dia do casamento";
  if (days === 1) return "1 dia depois";
  return `${days} dias depois`;
}

// The send date is a UTC calendar day, so format it in UTC too.
function formatDay(date: Date): string {
  return date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
}

/** Settings > Secções card for the post-wedding thank-you WhatsApp (POST /api/cron/thank-you). */
export default function ThankYouSettingsCard({ inv, updateInv }: { inv: Invitation; updateInv: (patch: Partial<Invitation>) => void }) {
  const daysAfter = inv.thankYouDaysAfter ?? THANK_YOU_DEFAULT_DAYS_AFTER;
  const audience = inv.thankYouAudience ?? THANK_YOU_DEFAULT_AUDIENCE;
  const dayOptions = DAYS_AFTER_OPTIONS.includes(daysAfter) ? DAYS_AFTER_OPTIONS : [...DAYS_AFTER_OPTIONS, daysAfter].sort((a, b) => a - b);
  const state = getThankYouState(inv);

  let status: string | null = null;
  switch (state.kind) {
    case "no-date":
      status = "Defina a data do casamento em Geral — sem ela nada será enviado.";
      break;
    case "scheduled":
      status = `Será enviado a ${formatDay(state.date)}.`;
      break;
    case "sending":
      status = `Em envio desde ${formatDay(state.date)} — cada convidado recebe-o uma única vez.`;
      break;
    case "past":
      status = `O período de envio terminou (${THANK_YOU_GRACE_DAYS} dias após ${formatDay(state.date)}).`;
      break;
  }

  return (
    <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", minWidth: 0 }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Gift size={20} className="grad" /></div>
          <div style={{ minWidth: 0 }}>
            <h4 style={{ fontWeight: 700 }}>Agradecimento Pós-Casamento</h4>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Depois do casamento, envia automaticamente uma mensagem de agradecimento por WhatsApp aos convidados.</p>
          </div>
        </div>
        <Toggle enabled={!!inv.thankYouEnabled} onToggle={v => updateInv({ thankYouEnabled: v })} />
      </div>
      {inv.thankYouEnabled && (
        <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
          <div className="field" style={{ margin: 0 }}>
            <label className="label" htmlFor="thank-you-days-after">Quando enviar</label>
            <select
              id="thank-you-days-after"
              className="input"
              value={daysAfter}
              onChange={e => updateInv({ thankYouDaysAfter: Number(e.target.value) })}
            >
              {dayOptions.map(d => (
                <option key={d} value={d}>{daysAfterLabel(d)}</option>
              ))}
            </select>
            {status && (
              <p role="status" style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>{status}</p>
            )}
          </div>

          <div className="field" style={{ margin: 0 }}>
            <label className="label">Quem recebe</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(8rem, 1fr))", gap: "0.5rem" }}>
              {THANK_YOU_AUDIENCES.map(a => {
                const selected = audience === a;
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateInv({ thankYouAudience: a })}
                    style={{
                      padding: "0.75rem",
                      borderRadius: "0.75rem",
                      textAlign: "left",
                      cursor: "pointer",
                      border: selected ? "2px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                      background: selected ? "hsl(var(--p) / 0.08)" : "hsl(var(--card2))",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{THANK_YOU_AUDIENCE_LABELS[a].label}</div>
                    <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))" }}>{THANK_YOU_AUDIENCE_LABELS[a].desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field" style={{ margin: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <label className="label" htmlFor="thank-you-template" style={{ margin: 0 }}>Mensagem</label>
              {inv.thankYouTemplate != null && (
                <button
                  type="button"
                  onClick={() => updateInv({ thankYouTemplate: null })}
                  style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}
                >
                  ↺ Restaurar padrão
                </button>
              )}
            </div>
            <textarea
              id="thank-you-template"
              className="input"
              rows={5}
              style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
              value={inv.thankYouTemplate ?? DEFAULT_THANK_YOU_TEMPLATE}
              onChange={e => updateInv({ thankYouTemplate: e.target.value })}
            />
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
              <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
              {THANK_YOU_MESSAGE_PLACEHOLDERS.map(({ token, label }) => (
                <button
                  key={token}
                  type="button"
                  className="btn btn-ghost"
                  title={label}
                  style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
                  onClick={() => updateInv({ thankYouTemplate: `${inv.thankYouTemplate ?? DEFAULT_THANK_YOU_TEMPLATE} ${token}` })}
                >
                  {token}
                </button>
              ))}
            </div>
            <p style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
              Só recebem os convidados com número de telefone, uma única vez. Requer o WhatsApp (Evolution API) configurado no servidor.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
