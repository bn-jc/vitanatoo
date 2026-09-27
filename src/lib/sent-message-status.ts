/**
 * SentMessage.status holds "FAILED" for a failed send, but for a successful
 * WhatsApp send it holds whatever status Evolution API returned (usually
 * "PENDING", i.e. queued for delivery) rather than "SENT". Anything that
 * isn't a failure was sent, so the dashboard reads it through this.
 */
export function normalizeSendStatus(status: string): "SENT" | "FAILED" {
  return status === "FAILED" ? "FAILED" : "SENT";
}
