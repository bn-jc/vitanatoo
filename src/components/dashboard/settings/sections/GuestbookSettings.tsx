"use client";
import React from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import Toggle from "@/components/ui/Toggle";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";

/** "Felicitações" (the guestbook): heading and whether messages wait for approval. */
export default function GuestbookSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const moderated = inv.requireMessageModeration !== false;
  return (
    <SettingsSection
      id="guestbook" icon={<BookOpen size={18} />} title="Mural de Felicitações" previewTarget="messages"
      summary={moderated ? "As mensagens aparecem depois de as aprovar." : "As mensagens aparecem logo."}
      enabled={!!inv.showGuestbook} onToggle={(v) => updateInv({ showGuestbook: v })}
    >
      <SectionHeadingField value={inv.messagesTitle} placeholder="Felicitações" onChange={(v) => updateInv({ messagesTitle: v })} />
      <div className="settings-option-row">
        <div>
          <label className="label">Aprovar as mensagens antes de aparecerem</label>
          <p className="settings-hint" style={{ margin: 0 }}>
            Aprova-as em <Link href={`/dashboard/${inv.id}/messages`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Mural</Link>.
          </p>
        </div>
        <Toggle label="Aprovar as mensagens antes de aparecerem" enabled={moderated} onToggle={(v) => updateInv({ requireMessageModeration: v })} />
      </div>
    </SettingsSection>
  );
}
