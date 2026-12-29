"use client";
import React from "react";
import { Users } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import { isAnniversary } from "@/lib/invitation-types";

const PARENTS = [
  { key: "brideMother", label: "Mãe da Noiva", placeholder: "Ex: Maria Silva", error: "brideMotherError" },
  { key: "brideFather", label: "Pai da Noiva", placeholder: "Ex: José Silva", error: "brideFatherError" },
  { key: "groomMother", label: "Mãe do Noivo", placeholder: "Ex: Ana Santos", error: "groomMotherError" },
  { key: "groomFather", label: "Pai do Noivo", placeholder: "Ex: António Santos", error: "groomFatherError" },
] as const;

/** "Pais & Bênção": the blessing line and the parents' names. */
export default function ParentsSettings() {
  const ctx = useSettingsContext();
  const { inv, updateInv } = ctx;
  // A wedding anniversary is the couple's own: it has no parents' blessing.
  if (!inv || isAnniversary(inv)) return null;
  const named = PARENTS.filter((p) => inv[p.key]).length;
  return (
    <SettingsSection
      id="parents" icon={<Users size={18} />} title="Pais & Bênção" previewTarget="hero"
      summary={named ? `${inv.parentsText || "Com a bênção de Deus"} · ${named} ${named === 1 ? "nome" : "nomes"}` : "A bênção e os nomes dos pais, no início do convite."}
      enabled={inv.showParents !== false} onToggle={(v) => updateInv({ showParents: v })}
    >
      <div className="field">
        <label htmlFor="parents-settings-frase-da-bencao" className="label">Frase da bênção</label>
        <input id="parents-settings-frase-da-bencao" type="text" className="input" placeholder="Com a bênção de Deus" value={inv.parentsText || ""} onChange={(e) => updateInv({ parentsText: e.target.value })} />
      </div>
      <div className="settings-two-col">
        {PARENTS.map((p) => (
          <div key={p.key} className="field">
            <label htmlFor={`parents-settings-${p.key}`} className="label">{p.label}</label>
            <input id={`parents-settings-${p.key}`} type="text" className="input" placeholder={p.placeholder} value={inv[p.key] || ""} onChange={(e) => updateInv({ [p.key]: e.target.value })} />
            {ctx[p.error] && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {ctx[p.error]}</div>}
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}
