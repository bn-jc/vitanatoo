/**
 * The one line every paced WhatsApp batch waits in: the RSVP reply queue
 * (src/lib/rsvp-reply-queue.ts) and the automatic guest messages
 * (src/lib/guest-message-queue.ts) each pause between their own messages,
 * but two of them running side by side would still send twice as fast.
 * So a batch only starts once the one before it has finished.
 */
let tail: Promise<unknown> = Promise.resolve();

export function inWhatsAppLane<T>(run: () => Promise<T>): Promise<T> {
  const result = tail.then(run);
  tail = result.catch(() => undefined);
  return result;
}
