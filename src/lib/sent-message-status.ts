/**
 * SentMessage.status is "SENT" or "FAILED". Rows written before that was
 * enforced hold Evolution API's own status (the WhatsApp provider before
 * Meta) for a successful send
 * (usually "PENDING", i.e. queued for delivery) instead of "SENT"; anything
 * that isn't a failure was sent, so the dashboard reads status through this.
 */
export function normalizeSendStatus(status: string): "SENT" | "FAILED" {
  return status === "FAILED" ? "FAILED" : "SENT";
}

/** The same rule as a Prisma filter: the messages that went out, older rows included. */
export const WENT_OUT = { not: "FAILED" };
