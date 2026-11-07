"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { getInvitations, type InvitationListItem } from "@/lib/invitations";
import { namesLine } from "@/lib/names-line";
import Toggle from "@/components/ui/Toggle";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";

/** "Felicitações" (the guestbook): heading, whether messages wait for approval,
 * and whether the mural is shared with the owner's other invitations. */
export default function GuestbookSettings() {
  const { inv, updateInv } = useSettingsContext();
  // The owner's other invitations, to offer sharing the mural with them.
  const [others, setOthers] = useState<InvitationListItem[] | null>(null);
  const invId = inv?.id;
  useEffect(() => {
    if (!invId) return;
    let cancelled = false;
    getInvitations().then((list) => { if (!cancelled) setOthers(list.filter((i) => i.id !== invId)); });
    return () => { cancelled = true; };
  }, [invId]);

  if (!inv) return null;
  const moderated = inv.requireMessageModeration !== false;
  const sharedWith = (others ?? []).filter((i) => i.shareGuestbook).map((i) => i.title);
  // Only worth offering with another invitation to share with (or to turn it off).
  const offerSharing = (others?.length ?? 0) > 0 || !!inv.shareGuestbook;
  const shareHint = !inv.shareGuestbook
    ? "Liga também nos outros convites para os convidados verem as mesmas mensagens em todos."
    : sharedWith.length > 0
      ? `Partilhado com ${namesLine(sharedWith)}.`
      : "Liga também nos outros convites com que o queres partilhar.";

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
      {offerSharing && (
        <div className="settings-option-row">
          <div>
            <label className="label">Partilhar o mural com os outros convites</label>
            <p className="settings-hint" style={{ margin: 0 }}>{shareHint}</p>
          </div>
          <Toggle label="Partilhar o mural com os outros convites" enabled={!!inv.shareGuestbook} onToggle={(v) => updateInv({ shareGuestbook: v })} />
        </div>
      )}
    </SettingsSection>
  );
}
