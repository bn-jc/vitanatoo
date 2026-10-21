/**
 * How long to wait between messages in a bulk WhatsApp send, so it looks
 * like a person sending them one by one rather than a script: WhatsApp bans
 * numbers that blast many messages back to back.
 *
 * Each gap is a random 15–45s, and every 8–12 messages (also random) there's
 * a longer 1.5–4 minute break, like someone stopping for a moment. Roughly
 * 40 messages take half an hour.
 */
export const SEND_GAP_MIN_MS = 15_000;
export const SEND_GAP_MAX_MS = 45_000;
export const BREAK_MIN_MS = 90_000;
export const BREAK_MAX_MS = 240_000;
export const BREAK_EVERY_MIN = 8;
export const BREAK_EVERY_MAX = 12;

const between = (min: number, max: number, random: () => number) => min + Math.floor(random() * (max - min + 1));

/**
 * The gaps one after another, for sends that don't know how many will
 * follow (src/lib/whatsapp-lane.ts): each next() is the wait before the
 * next message, with the same breaks every 8–12 as humanSendGaps().
 */
export function createSendPacer(random: () => number = Math.random): { next: () => number } {
  let sent = 0;
  let nextBreakAfter = between(BREAK_EVERY_MIN, BREAK_EVERY_MAX, random);
  return {
    next() {
      sent++;
      if (sent === nextBreakAfter) {
        nextBreakAfter += between(BREAK_EVERY_MIN, BREAK_EVERY_MAX, random);
        return between(BREAK_MIN_MS, BREAK_MAX_MS, random);
      }
      return between(SEND_GAP_MIN_MS, SEND_GAP_MAX_MS, random);
    },
  };
}

/**
 * Returns the gap (ms) to wait before each message after the first, for a
 * run of `count` messages: `gaps[i]` is the wait before message `i + 1`.
 */
export function humanSendGaps(count: number, random: () => number = Math.random): number[] {
  const pacer = createSendPacer(random);
  return Array.from({ length: Math.max(count - 1, 0) }, () => pacer.next());
}
