"use client";
import React from "react";
import { Shirt } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import { DRESS_CODE_MAX_LENGTH } from "@/lib/invite-options";

/** "Dress code": an optional line, e.g. "Smart Casual", shown after the programme. */
export default function DressCodeSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const value = inv.dressCode?.trim();
  return (
    <SettingsSection
      id="dress-code" icon={<Shirt size={18} />} title="Dress code" previewTarget="dress-code"
      summary={value || "O traje pedido aos convidados, por exemplo «Smart Casual». Opcional."}
    >
      <div className="field">
        <label htmlFor="dress-code-settings-value" className="label">Dress code (opcional)</label>
        <textarea id="dress-code-settings-value" className="input" rows={2} style={{ borderRadius: "1rem", resize: "vertical" }} maxLength={DRESS_CODE_MAX_LENGTH} placeholder="Smart Casual" value={inv.dressCode || ""} onChange={(e) => updateInv({ dressCode: e.target.value })} />
        <p className="settings-hint">Aparece depois do programa, como «Dress Code: {value || "Smart Casual"}». Deixe vazio para não mostrar.</p>
      </div>
    </SettingsSection>
  );
}
