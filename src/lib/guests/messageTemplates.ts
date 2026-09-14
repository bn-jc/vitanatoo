import type { Guest } from "@/lib/invitations";

export type BroadcastFilter = "NOT_SENT" | "NUDGE" | "CONFIRMED" | "ALL";

export interface MessageTemplates {
  waTemplate: string;
  nudgeTemplate: string;
  infoTemplate: string;
}

export type TemplateField = keyof MessageTemplates;

/**
 * Single source of truth for "which of the 3 templates applies to this guest
 * right now" — previously duplicated across the broadcast queue, the CSV
 * export, and the send handlers, each with its own copy of this branching.
 */
export function resolveTemplateForGuest(
  guest: Guest,
  filter: BroadcastFilter,
  templates: MessageTemplates,
  sharedGuestIds: string[]
): string {
  if (filter === "NUDGE") return templates.nudgeTemplate;
  if (filter === "CONFIRMED") return templates.infoTemplate;
  if (filter === "ALL") {
    if (guest.status === "CONFIRMED") return templates.infoTemplate;
    if (sharedGuestIds.includes(guest.id)) return templates.nudgeTemplate;
    return templates.waTemplate;
  }
  return templates.waTemplate; // NOT_SENT
}

/** Which template field the "NOT_SENT"/"NUDGE"/"CONFIRMED"/"ALL" filter edits/uses. */
export function getTemplateFieldForFilter(filter: BroadcastFilter): TemplateField {
  if (filter === "NUDGE") return "nudgeTemplate";
  if (filter === "CONFIRMED") return "infoTemplate";
  return "waTemplate"; // NOT_SENT and ALL both edit the initial-invite template
}

export interface TemplateChipInfo {
  label: string;
  color: string;
  bg: string;
}

/** Display info for the "Modelo: ..." chip shown above a guest's message preview. */
export function getTemplateChipInfo(
  guest: Guest,
  filter: BroadcastFilter,
  sharedGuestIds: string[]
): TemplateChipInfo {
  const isSent = sharedGuestIds.includes(guest.id);
  const isNudge = filter === "NUDGE" || (filter === "ALL" && isSent && guest.status !== "CONFIRMED");
  const isConfirmed = filter === "CONFIRMED" || (filter === "ALL" && guest.status === "CONFIRMED");

  if (isNudge) {
    return { label: "⏰ Lembrete de Presença", color: "hsl(45 90% 38%)", bg: "hsl(45 90% 55%/0.1)" };
  }
  if (isConfirmed) {
    return { label: "🎉 Mensagem de Confirmados", color: "hsl(145 60% 38%)", bg: "hsl(145 60% 50%/0.1)" };
  }
  return { label: "📩 Convite Inicial", color: "hsl(var(--p))", bg: "hsl(var(--p)/0.08)" };
}
