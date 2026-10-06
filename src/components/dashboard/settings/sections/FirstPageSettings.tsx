"use client";
import React from "react";
import { Type } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";

/** The top of the invitation once opened: the opening line, the big title and the welcome quote. */
export default function FirstPageSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  return (
    <SettingsSection
      id="first-page" icon={<Type size={18} />} title="Primeira página" previewTarget="hero"
      summary={`«${inv.welcomeText || "Convidam vos ao"} ${inv.eventTitle || "Casamento"}»${inv.message ? " · com mensagem" : ""}`}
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
        <label className="label">Mensagem de boas-vindas (opcional)</label>
        <textarea className="input" rows={3} style={{ borderRadius: "1rem" }} placeholder="A nossa jornada juntos..." value={inv.message || ""} onChange={(e) => updateInv({ message: e.target.value })} />
        <p className="settings-hint">Uma citação ou mensagem, logo abaixo da data e do local.</p>
      </div>
    </SettingsSection>
  );
}
