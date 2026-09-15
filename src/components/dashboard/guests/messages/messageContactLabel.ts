import type { Guest } from "@/lib/invitations";

const CHANNEL_LABEL: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  MANUAL: "Manual",
};

/** Human-readable "last contact" line for a guest row, e.g. "WhatsApp · há 2 dias". */
export function getLastContactLabel(guest: Guest): { text: string; tone: "none" | "ok" | "failed" } {
  if (!guest.lastMessageAt || !guest.lastMessageChannel) {
    return { text: "Nunca contactado", tone: "none" };
  }
  const channel = CHANNEL_LABEL[guest.lastMessageChannel] ?? guest.lastMessageChannel;
  const date = new Date(guest.lastMessageAt);
  const dateLabel = date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit" });
  if (guest.lastMessageStatus === "FAILED") {
    return { text: `${channel} · falhou em ${dateLabel}`, tone: "failed" };
  }
  return { text: `${channel} · ${dateLabel}`, tone: "ok" };
}
