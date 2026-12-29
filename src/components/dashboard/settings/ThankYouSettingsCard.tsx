"use client";
import { Gift } from "lucide-react";
import type { Invitation } from "@/lib/invitations";
import { isBirthday } from "@/lib/invitation-types";
import SettingsSection from "./SettingsSection";
import { THANK_YOU_DEFAULT_DAYS_AFTER, THANK_YOU_GRACE_DAYS, getThankYouState } from "@/lib/thank-you-notifications";

const DAYS_AFTER_OPTIONS = [0, 1, 2, 3, 5, 7, 14, 30];

function daysAfterLabel(days: number, ofEvent: string): string {
  if (days === 0) return `No próprio dia ${ofEvent}`;
  if (days === 1) return "1 dia depois";
  return `${days} dias depois`;
}

// The send date is a UTC calendar day, so format it in UTC too.
function formatDay(date: Date): string {
  return date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
}

/** Settings > Avançado card for the post-wedding thank-you WhatsApp (POST /api/cron/thank-you). */
export default function ThankYouSettingsCard({ inv, updateInv }: { inv: Invitation; updateInv: (patch: Partial<Invitation>) => void }) {
  const ofEvent = isBirthday(inv) ? "da festa" : "do casamento";
  const daysAfter = inv.thankYouDaysAfter ?? THANK_YOU_DEFAULT_DAYS_AFTER;
  const dayOptions = DAYS_AFTER_OPTIONS.includes(daysAfter) ? DAYS_AFTER_OPTIONS : [...DAYS_AFTER_OPTIONS, daysAfter].sort((a, b) => a - b);
  const state = getThankYouState(inv);

  let status: string | null = null;
  switch (state.kind) {
    case "no-date":
      status = `Defina a data ${ofEvent} em Geral — sem ela nada será enviado.`;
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
    <SettingsSection
      id="thank-you" icon={<Gift size={18} />} title={`Agradecimento depois ${ofEvent}`}
      summary={status ?? `Uma mensagem de agradecimento por WhatsApp a quem confirmou presença, depois ${ofEvent}.`}
      enabled={!!inv.thankYouEnabled} onToggle={v => updateInv({ thankYouEnabled: v })}
    >
      <>
          <div className="field" style={{ margin: 0 }}>
            <label className="label" htmlFor="thank-you-days-after">Quando enviar</label>
            <select
              id="thank-you-days-after"
              className="input"
              value={daysAfter}
              onChange={e => updateInv({ thankYouDaysAfter: Number(e.target.value) })}
            >
              {dayOptions.map(d => (
                <option key={d} value={d}>{daysAfterLabel(d, ofEvent)}</option>
              ))}
            </select>
            {status && (
              <p role="status" style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>{status}</p>
            )}
          </div>

          <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", margin: 0 }}>
            Recebem-no os convidados que confirmaram presença e têm número de telefone, uma única vez, com o modelo de agradecimento aprovado pela Meta. Requer o WhatsApp configurado no servidor.
          </p>
      </>
    </SettingsSection>
  );
}
