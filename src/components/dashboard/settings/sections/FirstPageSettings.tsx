"use client";
import React from "react";
import { Type } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { isBirthday } from "@/lib/invitation-types";
import SettingsSection from "../SettingsSection";
import RichTextArea from "@/components/ui/RichTextArea";
import { inviteTextColours } from "../inviteTextColours";

const DATE_STYLES = [{ id: "text", label: "Texto simples" }, { id: "calendar", label: "Calendário 📅" }] as const;

/** The top of the invitation once opened: the opening line, the big title, how the date shows, the verse and the welcome quote. */
export default function FirstPageSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const birthday = isBirthday(inv);
  // The big title of a birthday is the name.
  const bigTitle = birthday ? inv.honoreeName?.trim().split(/\s+/)[0] || "Ayla" : "Casamento";
  return (
    <SettingsSection
      id="first-page" icon={<Type size={18} />} title="Primeira página" previewTarget="hero"
      summary={`«${inv.welcomeText || "Convidam vos ao"} ${inv.eventTitle || bigTitle}»${inv.dateStyle === "calendar" ? " · calendário" : ""}${inv.verseText?.trim() ? " · com versículo" : ""}${inv.message ? " · com mensagem" : ""}`}
    >
      <div className="settings-two-col">
        <div className="field">
          <label htmlFor="first-page-settings-frase-de-abertura" className="label">Frase de abertura</label>
          <input id="first-page-settings-frase-de-abertura" type="text" className="input" placeholder="Convidam vos ao" value={inv.welcomeText || ""} onChange={(e) => updateInv({ welcomeText: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="first-page-settings-titulo-grande" className="label">Título grande</label>
          <input id="first-page-settings-titulo-grande" type="text" className="input" placeholder={bigTitle} value={inv.eventTitle || ""} onChange={(e) => updateInv({ eventTitle: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label className="label">Data</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {DATE_STYLES.map((d) => {
            const on = (inv.dateStyle || "text") === d.id;
            return (
              <button key={d.id} type="button" aria-pressed={on} className={`btn ${on ? "btn-primary" : "btn-ghost"}`} style={{ flex: 1, padding: "0.6rem", fontSize: "0.8rem", color: on ? "white" : undefined }} onClick={() => updateInv({ dateStyle: d.id === "text" ? null : d.id })}>
                {d.label}
              </button>
            );
          })}
        </div>
        <p className="settings-hint">O calendário mostra o mês com o dia marcado e quantos dias faltam.</p>
      </div>
      <div className="settings-two-col">
        <div className="field">
          <label htmlFor="first-page-settings-versiculo-ou-citacao-opcional" className="label">Versículo ou citação (opcional)</label>
          <textarea id="first-page-settings-versiculo-ou-citacao-opcional" className="input" rows={2} style={{ borderRadius: "1rem", resize: "vertical" }} maxLength={200} placeholder={birthday ? "Este é o dia que o Senhor fez." : "Tudo crê, tudo espera, tudo suporta."} value={inv.verseText || ""} onChange={(e) => updateInv({ verseText: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="first-page-settings-referencia" className="label">Referência</label>
          <input id="first-page-settings-referencia" type="text" className="input" maxLength={60} placeholder={birthday ? "Sl 118:24" : "1 Cor 13:7"} value={inv.verseRef || ""} onChange={(e) => updateInv({ verseRef: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="first-page-settings-mensagem-de-boas-vindas" className="label">Mensagem de boas-vindas (opcional)</label>
        <RichTextArea colors={inviteTextColours(inv)} id="first-page-settings-mensagem-de-boas-vindas" className="input" rows={3} style={{ borderRadius: "1rem" }} placeholder={birthday ? "Venha celebrar connosco!" : "A nossa jornada juntos..."} value={inv.message || ""} onChange={(v) => updateInv({ message: v })} />
        <p className="settings-hint">Uma citação ou mensagem, logo abaixo da data e do local.</p>
      </div>
    </SettingsSection>
  );
}
