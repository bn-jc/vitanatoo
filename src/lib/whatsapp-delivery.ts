import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";

/**
 * Delivery failures Meta reports after the fact. Meta accepts a message as
 * soon as it's sent (that's when it's logged as SENT), and only later says,
 * through the webhook (POST /api/whatsapp/webhook), whether it couldn't be
 * delivered: a number not on WhatsApp, a template whose variables don't
 * match what was approved, the number's daily limit of new conversations.
 * Those turn the logged message to FAILED, so the guest shows under
 * "Falhou" in the Messages tab, to fix and resend.
 */

export interface DeliveryFailure {
  /** Meta's id for the message (SentMessage.messageId). */
  messageId: string;
  /** e.g. "131026 Message undeliverable", for the log. */
  reason: string;
}

/** Pulls the failed-delivery statuses out of a webhook body; ignores sent/delivered/read. */
export function extractDeliveryFailures(body: unknown): DeliveryFailure[] {
  const failures: DeliveryFailure[] = [];
  const entries = (body as { entry?: unknown[] })?.entry;
  if (!Array.isArray(entries)) return failures;
  for (const entry of entries) {
    for (const change of (entry as { changes?: unknown[] })?.changes ?? []) {
      const statuses = (change as { value?: { statuses?: unknown[] } })?.value?.statuses ?? [];
      for (const status of statuses) {
        const s = status as { id?: string; status?: string; errors?: { code?: number; title?: string; message?: string }[] };
        if (s.status !== "failed" || !s.id) continue;
        const error = s.errors?.[0];
        const reason = [error?.code, error?.title || error?.message].filter(Boolean).join(" ") || "unknown";
        failures.push({ messageId: s.id, reason });
      }
    }
  }
  return failures;
}

/** Marks the message as FAILED; returns whether it was one this instance logged. Never throws. */
export async function recordDeliveryFailure({ messageId, reason }: DeliveryFailure): Promise<boolean> {
  try {
    const { count } = await prisma.sentMessage.updateMany({ where: { messageId }, data: { status: "FAILED" } });
    logError("WhatsApp Delivery", `Message ${messageId} wasn't delivered: ${reason}${count === 0 ? " (not in the log)" : ""}`);
    return count > 0;
  } catch (error) {
    logError("WhatsApp Delivery", error);
    return false;
  }
}
