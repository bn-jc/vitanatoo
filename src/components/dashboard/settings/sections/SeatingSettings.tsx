"use client";
import React from "react";
import Link from "next/link";
import { Layout } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import Toggle from "@/components/ui/Toggle";
import { useInstance } from "@/lib/InstanceContext";
import { hasPaidTools } from "@/lib/plans";
import PaidPlanNote from "@/components/dashboard/PaidPlanNote";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import RevealDateField from "./RevealDateField";
import { formatDate } from "@/lib/date-utils";
import RichTextArea from "@/components/ui/RichTextArea";
import { inviteTextColours } from "../inviteTextColours";

/** "Mapa de Mesas": heading, when guests see their table, and the WhatsApp on that day. */
export default function SeatingSettings() {
  const { inv, updateInv } = useSettingsContext();
  const { mode } = useInstance();
  if (!inv) return null;
  // The tables themselves come with a paid plan (src/lib/plans.ts).
  if (!hasPaidTools(mode, inv) && !inv.showSeating) {
    return (
      <PaidPlanNote invitationId={inv.id}>
        <strong>Mapa de Mesas.</strong> Com um plano, organiza as mesas e cada convidado vê a sua no convite.
      </PaidPlanNote>
    );
  }
  return (
    <SettingsSection
      id="seating" icon={<Layout size={18} />} title="Mapa de Mesas"
      summary={inv.seatingRevealDate ? `Cada convidado vê a sua mesa a partir de ${formatDate(inv.seatingRevealDate)}.` : "Cada convidado vê a sua mesa no convite."}
      enabled={!!inv.showSeating} onToggle={(v) => updateInv({ showSeating: v, seatingRevealDate: v ? inv.seatingRevealDate : undefined })}
    >
      <SectionHeadingField value={inv.seatingTitle} placeholder="Mapa de Mesas" onChange={(v) => updateInv({ seatingTitle: v })} />
      <p className="settings-hint" style={{ marginTop: "-0.5rem" }}>
        As mesas e quem se senta em cada uma organizam-se em <Link href={`/dashboard/${inv.id}/guests?section=tables`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Convidados › Mesas</Link>.
      </p>
      <div className="settings-option-row">
        <div>
          <label className="label">Mostrar a mesa vista de cima</label>
          <p className="settings-hint" style={{ margin: 0 }}>Desenha uma cadeira por lugar da mesa, com os do convidado em destaque. Mostra só quantos lugares estão ocupados, nunca por quem.</p>
        </div>
        <Toggle label="Mostrar a mesa vista de cima" enabled={!!inv.showSeatMap} onToggle={(v) => updateInv({ showSeatMap: v })} />
      </div>
      <RevealDateField
        value={inv.seatingRevealDate}
        onChange={(v) => updateInv({ seatingRevealDate: v })}
        laterText={(d) => `O mapa só fica visível a partir de ${d}.`}
        nowText="Opcional. Sem data, o mapa fica visível desde já."
        clearTitle="Remover data — o mapa ficará visível imediatamente"
      />
      {inv.seatingRevealDate && (
        <>
          <div className="field">
            <label htmlFor="seating-settings-nota-ate-la-opcional" className="label">Nota até lá (opcional)</label>
            <RichTextArea colors={inviteTextColours(inv)} id="seating-settings-nota-ate-la-opcional" className="input" rows={3} style={{ borderRadius: "1rem", width: "100%", resize: "vertical" }} placeholder="Ex: Entretanto, não se esqueça de confirmar a sua presença!" value={inv.seatingRevealNote || ""} onChange={(v) => updateInv({ seatingRevealNote: v })} />
            <p className="settings-hint">Aparece por baixo de «A sua mesa será revelada no dia…» até à data.</p>
          </div>
          <div className="settings-option-row">
            <div>
              <label className="label">Avisar cada convidado por WhatsApp nesse dia</label>
              <p className="settings-hint" style={{ margin: 0 }}>Envia-lhe a sua mesa no dia da revelação.</p>
            </div>
            <Toggle label="Avisar por WhatsApp no dia da revelação" enabled={inv.notifyGuestOnTableReveal !== false} onToggle={(v) => updateInv({ notifyGuestOnTableReveal: v })} />
          </div>
        </>
      )}
    </SettingsSection>
  );
}
