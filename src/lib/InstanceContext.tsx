"use client";

import { createContext, useContext } from "react";
import type { InstanceMode, SalesContact } from "@/lib/instance-mode";

export interface InstanceInfo {
  mode: InstanceMode;
  sales: SalesContact;
  /** This instance's storage address, to know which photos have a small copy
   * (src/lib/photo-variants.ts); null without storage. */
  photoBase: string | null;
  /** WhatsApp goes through Meta's Cloud API, as the couple's approved
   * templates (src/lib/whatsapp-meta.ts): the message texts written in the
   * dashboard don't apply then. */
  whatsAppTemplates: boolean;
}

const InstanceContext = createContext<InstanceInfo>({
  mode: "couple",
  sales: { whatsapp: null, email: null },
  photoBase: null,
  whatsAppTemplates: false,
});

/**
 * Exposes the server-read, per-deployment instance info (see
 * src/lib/instance-mode.ts) to client components. Filled in by the root
 * layout at request time, so one built image works in either mode.
 */
export function InstanceProvider({ value, children }: { value: InstanceInfo; children: React.ReactNode }) {
  return <InstanceContext.Provider value={value}>{children}</InstanceContext.Provider>;
}

export function useInstance(): InstanceInfo {
  return useContext(InstanceContext);
}
