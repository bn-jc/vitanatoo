"use client";
import React from "react";
import { CalendarCheck } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import Toggle from "@/components/ui/Toggle";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import PaidPlanNote from "@/components/dashboard/PaidPlanNote";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import RsvpCardPicker from "../RsvpCardPicker";
import CalendarMessageEditor from "./CalendarMessageEditor";
import { formatDate } from "@/lib/date-utils";
import { isBirthday } from "@/lib/invitation-types";
import { getRsvpDeadline, DEFAULT_RSVP_DAYS_BEFORE_EVENT } from "@/lib/rsvp-deadline";

/**
 * "Confirmar Presença": everything about answering — heading, deadline, the
 * WhatsApp (and card) a guest gets when they answer, the automatic
 * reminder, and the text added to their calendar.
 */
export default function RsvpSettings() {
  const { inv, updateInv } = useSettingsContext();
  const { mode } = useInstance();
  if (!inv) return null;
  const deadline = getRsvpDeadline(inv);
  // On the free plan Vitana sends nothing (src/lib/plans.ts): those switches wait for a plan.
  const free = isFreeEvent(mode, inv);
  const notify = !free && inv.notifyGuestOnRsvp !== false;

  const summary = [
    deadline && `Até ${formatDate(deadline.date.toISOString())}`,
    notify && "confirmação por WhatsApp",
    inv.askAttendingCount && "quantos vêm",
    inv.askCompanionNames && "nomes dos acompanhantes",
    !free && inv.rsvpReminderEnabled && "lembrete automático",
  ].filter(Boolean).join(" · ");

  return (
    <SettingsSection id="rsvp" icon={<CalendarCheck size={18} />} title="Confirmar Presença" previewTarget="rsvp" summary={summary || "Como os convidados respondem."}>
      <SectionHeadingField value={inv.rsvpTitle} placeholder="Confirmar Presença" onChange={(v) => updateInv({ rsvpTitle: v })} />
      <div className="field">
        <label htmlFor="rsvp-settings-prazo-para-responder" className="label">Prazo para responder</label>
        <input id="rsvp-settings-prazo-para-responder" type="date" className="input" value={inv.rsvpDeadlineDate?.split("T")[0] || ""} onChange={(e) => updateInv({ rsvpDeadlineDate: e.target.value })} />
        <p className="settings-hint">Depois desta data já não se pode confirmar. Sem data, o prazo é {DEFAULT_RSVP_DAYS_BEFORE_EVENT} dias antes {isBirthday(inv) ? "da festa" : "do casamento"}.</p>
      </div>
      <div className="settings-option-row">
        <div>
          <label className="label">Deixar dizer quantos vêm</label>
          <p className="settings-hint" style={{ margin: 0 }}>Quem é convidado para mais de uma pessoa pode confirmar para menos (por exemplo, 3 de 4). Nunca para mais. As contagens e as mesas passam a contar só quem vem.</p>
        </div>
        <Toggle label="Deixar dizer quantos vêm" enabled={inv.askAttendingCount === true} onToggle={(v) => updateInv({ askAttendingCount: v })} />
      </div>
      <div className="settings-option-row">
        <div>
          <label className="label">Pedir os nomes dos acompanhantes</label>
          <p className="settings-hint" style={{ margin: 0 }}>Quem é convidado para mais de uma pessoa pode indicar, ao confirmar, os nomes de quem vem consigo. Se já os escreveu na ficha do convidado, ele vê-os e pode deixá-los, corrigi-los ou retirá-los.</p>
        </div>
        <Toggle label="Pedir os nomes dos acompanhantes" enabled={inv.askCompanionNames === true} onToggle={(v) => updateInv({ askCompanionNames: v })} />
      </div>
      <div className="settings-option-row">
        <div>
          <label className="label">Aviso sobre crianças</label>
          <p className="settings-hint" style={{ margin: 0 }}>Mostra no formulário: «Este convite não é extensível a crianças fora do número de pessoas indicado. Crianças incluídas no convite devem vir sempre acompanhadas por um responsável.»</p>
        </div>
        <Toggle label="Aviso sobre crianças" enabled={inv.showChildrenNote !== false} onToggle={(v) => updateInv({ showChildrenNote: v })} />
      </div>
      {free ? (
        <PaidPlanNote invitationId={inv.id}>
          <strong>As respostas ficam no painel.</strong> Com um plano, a Vitana envia também a confirmação por WhatsApp a quem responde e um lembrete automático a quem ainda não respondeu.
        </PaidPlanNote>
      ) : <>
      <div className="settings-option-row">
        <div>
          <label className="label">Mensagem de WhatsApp a quem responde</label>
          <p className="settings-hint" style={{ margin: 0 }}>Assim que um convidado confirma ou recusa, pelo convite ou pelos botões da mensagem, recebe o modelo aprovado de confirmação (com o cartão) ou de recusa.</p>
        </div>
        <Toggle label="Mensagem de WhatsApp a quem responde" enabled={notify} onToggle={(v) => updateInv({ notifyGuestOnRsvp: v })} />
      </div>
      {notify && <RsvpCardPicker inv={inv} updateInv={updateInv} />}
      <div className="settings-option-row">
        <div>
          <label className="label">Lembrete automático a quem ainda não respondeu</label>
          <p className="settings-hint" style={{ margin: 0 }}>Envia por WhatsApp o modelo de lembrete aprovado 3 dias antes do prazo.</p>
        </div>
        <Toggle label="Lembrete automático a quem ainda não respondeu" enabled={inv.rsvpReminderEnabled === true} onToggle={(v) => updateInv({ rsvpReminderEnabled: v })} />
      </div>
      </>}
      <CalendarMessageEditor />
    </SettingsSection>
  );
}
