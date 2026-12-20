import { useEffect, useState } from "react";

export interface WhatsAppAllowanceState {
  applies: boolean;
  approved: boolean;
  limit: number | null;
  used: number;
}

/**
 * The invitation's WhatsApp approval on the shared app (src/lib/whatsapp-allowance.ts),
 * or null while loading or if it couldn't be read. `version` reloads it.
 */
export function useWhatsAppAllowance(invitationId: string | undefined, version = 0): WhatsAppAllowanceState | null {
  const [state, setState] = useState<WhatsAppAllowanceState | null>(null);
  useEffect(() => {
    if (!invitationId) return;
    let cancelled = false;
    fetch(`/api/invitations/${invitationId}/whatsapp-allowance`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (!cancelled && data && typeof data.applies === "boolean") setState(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [invitationId, version]);
  return state;
}
