"use client";
import React from "react";
import { Hourglass } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import { isWedding } from "@/lib/invitation-types";

export default function CountdownSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  return (
    <SettingsSection
      id="countdown" icon={<Hourglass size={18} />} title="Contagem Decrescente" previewTarget="hero"
      summary="Mostra quanto tempo falta para o grande dia."
      enabled={!!inv.showCountdown} onToggle={(v) => updateInv({ showCountdown: v })}
    >
      <p className="settings-hint" style={{ margin: 0 }}>Conta a partir da data {isWedding(inv) ? "do casamento" : "da festa"} (em Geral). Não há mais nada a configurar.</p>
    </SettingsSection>
  );
}
