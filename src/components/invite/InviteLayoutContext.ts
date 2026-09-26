"use client";
import { createContext, useContext } from "react";
import type { InviteLayout } from "@/lib/layouts";

/** The invitation's resolved layout (see resolveLayout), provided by
 * InviteClient so deeply nested pieces like SectionTitle can adapt without
 * threading a prop through every section component. */
export const InviteLayoutContext = createContext<InviteLayout>("classic");

export function useInviteLayout(): InviteLayout {
  return useContext(InviteLayoutContext);
}
