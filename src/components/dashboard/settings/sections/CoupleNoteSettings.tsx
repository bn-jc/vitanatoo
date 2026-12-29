"use client";
import React from "react";
import { PenLine } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import RichTextArea from "@/components/ui/RichTextArea";
import { stripFormatting } from "@/lib/richText";
import { inviteTextColours } from "../inviteTextColours";

/** "Nota dos noivos" ("Nota pessoal" on a birthday): a short handwritten-style note, signed with the couple's names, at the end of the invitation. */
export default function CoupleNoteSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const birthday = isBirthday(inv);
  const signature = (birthday && inv.hostsLine?.trim()) || formatCoupleFirstNames(inv) || (birthday ? "quem convida" : "os noivos");
  const note = stripFormatting(inv.coupleNote ?? "").trim();
  return (
    <SettingsSection
      id="couple-note" icon={<PenLine size={18} />} title={birthday ? "Nota pessoal" : "Nota dos noivos"} previewTarget="couple-note"
      summary={note ? `«${note.length > 60 ? `${note.slice(0, 60)}…` : note}»` : "Uma nota escrita à mão, no fim do convite. Opcional."}
    >
      <div className="field">
        <label htmlFor="couple-note-settings-a-vossa-nota-opcional" className="label">{birthday ? "A nota (opcional)" : "A vossa nota (opcional)"}</label>
        <RichTextArea colors={inviteTextColours(inv)} id="couple-note-settings-a-vossa-nota-opcional" className="input" rows={3} maxLength={400} style={{ borderRadius: "1rem", width: "100%", resize: "vertical" }} placeholder="Mal podemos esperar para celebrar convosco!" value={inv.coupleNote || ""} onChange={(v) => updateInv({ coupleNote: v })} />
        <p className="settings-hint">Aparece no fim do convite, com letra de mão e assinada «{signature}». Deixe vazio para não mostrar.</p>
      </div>
    </SettingsSection>
  );
}
