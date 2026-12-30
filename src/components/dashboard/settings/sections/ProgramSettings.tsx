"use client";
import React, { useState } from "react";
import { Clock, Plus } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import ProgramItemRow from "../ProgramItemRow";
import { PROGRAM_NOTE_MAX_LENGTH } from "@/lib/invite-options";
import { isBirthday } from "@/lib/invitation-types";
import RichTextArea from "@/components/ui/RichTextArea";
import { inviteTextColours } from "../inviteTextColours";

/** "Programa do Dia": heading, the moments of the day, and how they're laid out (list or timeline). */
export default function ProgramSettings() {
  const { inv, updateInv, setConfirmModal } = useSettingsContext();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  if (!inv) return null;

  const items = inv.programItems || [];
  const moveItem = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    updateInv({ programItems: next });
  };
  const removeItem = (i: number) => setConfirmModal({
    show: true,
    title: "Remover Item do Programa",
    description: "Tem a certeza que deseja remover este item do programa?",
    onConfirm: () => updateInv({ programItems: items.filter((_, idx) => idx !== i) }),
  });

  return (
    <SettingsSection
      id="program" icon={<Clock size={18} />} title="Programa do Dia" previewTarget="program"
      summary={items.length ? items.map((it) => [it.time, it.title].filter(Boolean).join(" ")).filter(Boolean).join(" · ") || `${items.length} momentos` : "Os momentos do dia, com hora e local."}
      enabled={!!inv.showProgram} onToggle={(v) => updateInv({ showProgram: v })}
    >
      <SectionHeadingField value={inv.programTitle} placeholder="Programa do Dia" onChange={(v) => updateInv({ programTitle: v })} />
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {items.map((item, i) => (
          <ProgramItemRow
            key={item.id}
            item={item}
            titleExample={isBirthday(inv) ? "Ex: Cantar os parabéns" : "Ex: Cerimónia Religiosa"}
            isExpanded={!!expanded[item.id]}
            onToggleExpand={() => setExpanded((p) => ({ ...p, [item.id]: !p[item.id] }))}
            onRemove={() => removeItem(i)}
            onMoveUp={i > 0 ? () => moveItem(i, i - 1) : undefined}
            onMoveDown={i < items.length - 1 ? () => moveItem(i, i + 1) : undefined}
            onFieldChange={(field, value) => {
              const next = [...items];
              next[i] = { ...next[i], [field]: value };
              updateInv({ programItems: next });
            }}
          />
        ))}
        <button type="button" className="btn btn-ghost" style={{ width: "100%", border: "2px dashed hsl(var(--border))", borderRadius: "1rem", padding: "1rem" }} onClick={() => {
          const newItem = { id: Math.random().toString(36).slice(2), time: "", title: "", location: "", map: "" };
          updateInv({ programItems: [...items, newItem] });
          setExpanded((p) => ({ ...p, [newItem.id]: true }));
        }}>
          <Plus size={16} /> Adicionar momento
        </button>
      </div>
      <div className="field">
        <label htmlFor="program-settings-note" className="label">Nota (opcional)</label>
        <RichTextArea colors={inviteTextColours(inv)} id="program-settings-note" className="input" rows={2} maxLength={PROGRAM_NOTE_MAX_LENGTH} placeholder={isBirthday(inv) ? "Vamos ter muitas brincadeiras para pais e crianças." : "Há estacionamento junto ao local da festa."} value={inv.programNote || ""} onChange={(v) => updateInv({ programNote: v })} style={{ resize: "vertical" }} />
        <p className="settings-hint">Aparece por baixo dos momentos do programa. Deixe vazio para não mostrar.</p>
      </div>
      <div className="field">
        <label className="label">Estilo</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {([{ id: "list", label: "Lista" }, { id: "timeline", label: "Linha do tempo" }] as const).map((st) => {
            const on = (inv.programStyle || "list") === st.id;
            return (
              <button key={st.id} type="button" aria-pressed={on} className={`btn ${on ? "btn-primary" : "btn-ghost"}`} style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: on ? "white" : undefined }} onClick={() => updateInv({ programStyle: st.id === "list" ? null : st.id })}>
                {st.label}
              </button>
            );
          })}
        </div>
        <p className="settings-hint">A linha do tempo mostra cada momento com um ícone, ligado ao seguinte.</p>
      </div>
      {inv.programStyle !== "timeline" && (
      <div className="field">
        <label className="label">Alinhamento</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {([{ id: "left", label: "Esquerda" }, { id: "center", label: "Centro" }, { id: "right", label: "Direita" }] as const).map((a) => {
            const on = (inv.programAlignment || "center") === a.id;
            return (
              <button key={a.id} type="button" aria-pressed={on} className={`btn ${on ? "btn-primary" : "btn-ghost"}`} style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: on ? "white" : undefined }} onClick={() => updateInv({ programAlignment: a.id })}>
                {a.label}
              </button>
            );
          })}
        </div>
      </div>
      )}
    </SettingsSection>
  );
}
