"use client";
import React, { useState } from "react";
import { Users } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { isBirthday } from "@/lib/invitation-types";
import { parentRows } from "@/lib/parents";
import SettingsSection from "../SettingsSection";

const PARENTS = [
  { key: "brideMother", label: "Mãe da Noiva", placeholder: "Ex: Maria Silva", error: "brideMotherError" },
  { key: "brideFather", label: "Pai da Noiva", placeholder: "Ex: José Silva", error: "brideFatherError" },
  { key: "groomMother", label: "Mãe do Noivo", placeholder: "Ex: Ana Santos", error: "groomMotherError" },
  { key: "groomFather", label: "Pai do Noivo", placeholder: "Ex: António Santos", error: "groomFatherError" },
] as const;

/**
 * "Pais & Bênção": the blessing line and the parents' names. A wedding's: a
 * birthday has "Quem convida" instead, and shows this only when its invitation
 * already names someone here (it used to be offered), to change or take off.
 */
export default function ParentsSettings() {
  const ctx = useSettingsContext();
  const { inv, updateInv } = ctx;
  const birthday = isBirthday(inv);
  // As it was on arriving, so the card doesn't go while a name is being cleared.
  const [shown] = useState(() => (birthday && inv && parentRows(inv).length > 0 ? PARENTS.filter((p) => inv[p.key]?.trim()) : []));
  if (!inv || (birthday && !shown.length)) return null;
  const parents = birthday ? shown : PARENTS;
  const named = PARENTS.filter((p) => inv[p.key]?.trim()).length;
  return (
    <SettingsSection
      id="parents" icon={<Users size={18} />} title="Pais & Bênção" fillWhenAsked previewTarget="hero"
      summary={named ? `${inv.parentsText || "Com a bênção de Deus"} · ${named} ${named === 1 ? "nome" : "nomes"}` : "A bênção e os nomes dos pais, no início do convite."}
      enabled={inv.showParents !== false} onToggle={(v) => updateInv({ showParents: v })}
    >
      <div className="field">
        <label htmlFor="parents-settings-frase-da-bencao" className="label">Frase da bênção</label>
        <input id="parents-settings-frase-da-bencao" type="text" className="input" placeholder="Com a bênção de Deus" value={inv.parentsText || ""} onChange={(e) => updateInv({ parentsText: e.target.value })} />
        {!named && <p className="settings-hint">A frase só aparece no convite com pelo menos um nome.</p>}
      </div>
      <div className="settings-two-col">
        {parents.map((p) => (
          <div key={p.key} className="field">
            <label htmlFor={`parents-settings-${p.key}`} className="label">{birthday ? p.label.split(" ")[0] : p.label}</label>
            <input id={`parents-settings-${p.key}`} type="text" className="input" placeholder={p.placeholder} value={inv[p.key] || ""} onChange={(e) => updateInv({ [p.key]: e.target.value })} />
            {ctx[p.error] && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {ctx[p.error]}</div>}
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}
