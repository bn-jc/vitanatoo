import type { Guest } from "@/lib/invitations";
import { guestPhones, unreachedPhones } from "@/lib/guest-phones";

const CHANNEL_LABEL: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  MANUAL: "Manual",
};

/** Human-readable "last contact" line for a guest row, e.g. "WhatsApp · há 2 dias". */
export function getLastContactLabel(guest: Guest): { text: string; tone: "none" | "ok" | "warn" | "failed" } {
  if (!guest.lastMessageAt || !guest.lastMessageChannel) {
    return { text: "Nunca contactado", tone: "none" };
  }
  const channel = CHANNEL_LABEL[guest.lastMessageChannel] ?? guest.lastMessageChannel;
  const date = new Date(guest.lastMessageAt);
  const dateLabel = date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit" });
  if (guest.lastMessageStatus === "FAILED") {
    return { text: `${channel} · falhou em ${dateLabel}`, tone: "failed" };
  }
  const unreached = unreachedPhones(guest).length;
  if (unreached > 0) {
    const total = guestPhones(guest).length;
    return { text: `${channel} · ${dateLabel} · chegou a ${total - unreached} de ${total} números`, tone: "warn" };
  }
  return { text: `${channel} · ${dateLabel}`, tone: "ok" };
}

/** "⏰ Lembrete automático · 05/03" when the RSVP-reminder cron already WhatsApped this guest, else null. */
export function getAutoReminderLabel(guest: Guest): string | null {
  if (!guest.rsvpReminderNotifiedAt) return null;
  const date = new Date(guest.rsvpReminderNotifiedAt);
  return `⏰ Lembrete automático · ${date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit" })}`;
}

/** "🎁 Lista de presentes · 09/11" once the gift-list message went to this guest, else null. */
export function getRegistryLabel(guest: Guest): string | null {
  if (!guest.registryNotifiedAt) return null;
  const date = new Date(guest.registryNotifiedAt);
  return `🎁 Lista de presentes · ${date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit" })}`;
}

/** "💛 Agradecimento automático · 21/06" when the thank-you cron already WhatsApped this guest, else null. */
export function getAutoThankYouLabel(guest: Guest): string | null {
  if (!guest.thankYouNotifiedAt) return null;
  const date = new Date(guest.thankYouNotifiedAt);
  return `💛 Agradecimento automático · ${date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit" })}`;
}
