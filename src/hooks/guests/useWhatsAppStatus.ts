import { useEffect, useState } from "react";
import type { IntegrationState } from "@/lib/integrations";

/**
 * Whether this instance's WhatsApp (Meta's Cloud API) is set up and accepted,
 * from /api/integrations/status. Null until known (or if the check itself
 * fails), so callers only act on a definite answer.
 */
export function useWhatsAppStatus(): IntegrationState | null {
  const [state, setState] = useState<IntegrationState | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/integrations/status?only=whatsapp")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (!cancelled && data?.whatsapp?.state) setState(data.whatsapp.state); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return state;
}
