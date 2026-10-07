"use client";
import React from "react";
import { Type } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";

const DATE_STYLES = [{ id: "text", label: "Texto simples" }, { id: "calendar", label: "Calendário 📅" }] as const;

/** The top of the invitation once opened: the opening line, the big title, how the date shows, the verse and the welcome quote. */
export default function FirstPageSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  return (
    <SettingsSection
      id="first-page" icon={<Type size={18} />} title="Primeira página" previewTarget="hero"
      summary={`«${inv.welcomeText || "Convidam vos ao"} ${inv.eventTitle || "Casamento"}»${inv.dateStyle === "calendar" ? " · calendário" : ""}${inv.verseText?.trim() ? " · com versículo" : ""}${inv.message ? " · com mensagem" : ""}`}
    >
      <div className="settings-two-col">
        <div className="field">
          <label className="label">Frase de abertura</label>
          <input type="text" className="input" placeholder="Convidam vos ao" value={inv.welcomeText || ""} onChange={(e) => updateInv({ welcomeText: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">Título grande</label>
          <input type="text" className="input" placeholder="Casamento" value={inv.eventTitle || ""} onChange={(e) => updateInv({ eventTitle: e.target.value })} />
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
          <label className="label">Versículo ou citação (opcional)</label>
          <input type="text" className="input" maxLength={200} placeholder="Tudo crê, tudo espera, tudo suporta." value={inv.verseText || ""} onChange={(e) => updateInv({ verseText: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">Referência</label>
          <input type="text" className="input" maxLength={60} placeholder="1 Cor 13:7" value={inv.verseRef || ""} onChange={(e) => updateInv({ verseRef: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label className="label">Mensagem de boas-vindas (opcional)</label>
        <textarea className="input" rows={3} style={{ borderRadius: "1rem" }} placeholder="A nossa jornada juntos..." value={inv.message || ""} onChange={(e) => updateInv({ message: e.target.value })} />
        <p className="settings-hint">Uma citação ou mensagem, logo abaixo da data e do local.</p>
      </div>
    </SettingsSection>
  );
}
