import { useState } from "react";
import { saveInvitation, type Invitation } from "@/lib/invitations";
import {
  DEFAULT_WA_TEMPLATE,
  DEFAULT_NUDGE_TEMPLATE,
  DEFAULT_INFO_TEMPLATE,
  type MessageTemplates,
} from "@/lib/guests/messageTemplates";

/**
 * The 3 WhatsApp/SMS message templates (initial invite, nudge,
 * confirmed-info), persisted server-side on the Invitation itself — so
 * they're identical across every device/browser the owner uses, unlike the
 * old localStorage-only copies. Null on the invitation means "use the app
 * default".
 */
export function useInvitationTemplates(
  inv: Invitation | null,
  setInv: (inv: Invitation) => void
) {
  const [saving, setSaving] = useState(false);

  const templates: MessageTemplates = {
    waTemplate: inv?.waTemplate || DEFAULT_WA_TEMPLATE,
    nudgeTemplate: inv?.nudgeTemplate || DEFAULT_NUDGE_TEMPLATE,
    infoTemplate: inv?.infoTemplate || DEFAULT_INFO_TEMPLATE,
  };

  const saveTemplates = async (patch: Partial<MessageTemplates>): Promise<boolean> => {
    if (!inv) return false;
    setSaving(true);
    try {
      const updated = await saveInvitation({ ...inv, ...patch });
      if (!updated) return false;
      setInv(updated);
      return true;
    } finally {
      setSaving(false);
    }
  };

  return { templates, saving, saveTemplates };
}
