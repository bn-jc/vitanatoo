"use client";
import { useMemo, useSyncExternalStore } from "react";
import InviteClient from "@/app/[eventSlug]/InviteClient";
import type { Invitation } from "@/lib/invitations";
import { onPreviewChange, readPreview } from "@/lib/new-invitation";

/**
 * The invitation being created, with the names just typed, drawn by the real
 * invitation (LookStep shows it in an iframe). Nothing is saved yet: it comes
 * from this tab's own storage, so on its own the address shows nothing.
 */
export default function NewInvitationPreview() {
  const stored = useSyncExternalStore(onPreviewChange, readPreview, () => null);
  const inv = useMemo(() => (stored ? (JSON.parse(stored) as Invitation) : null), [stored]);
  if (!inv) return null;
  return <InviteClient key={stored} initialInvitation={inv} />;
}
