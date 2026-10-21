import { createSendPacer } from "@/lib/whatsapp-pacing";

/**
 * The one line every server-side WhatsApp send to guests waits in: the
 * replies to RSVPs (several guests can confirm in the same minute, say right
 * after the invite went out), the RSVP reply queue and the automatic guest
 * messages (src/lib/guest-message-queue.ts). Sends go one at a time, each a
 * random, person-like gap after the one before (createSendPacer(): 15–45s,
 * with a longer break every 8–12), however many callers there are, since
 * WhatsApp bans numbers that send in bursts. A send after a quiet spell goes
 * straight away, so a lone confirmation is answered at once.
 */

/** After this long without a send, the next one doesn't wait and the break count starts over. */
export const QUIET_SPELL_MS = 10 * 60_000;

export interface WhatsAppLaneOptions {
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createWhatsAppLane({ wait = sleep, now = Date.now, random = Math.random }: WhatsAppLaneOptions = {}) {
  let tail: Promise<unknown> = Promise.resolve();
  let lastSentAt: number | null = null;
  let pacer = createSendPacer(random);

  /** Runs send() once its turn comes and its gap has passed; resolves or rejects as it does. */
  return function sendPaced<T>(send: () => Promise<T>): Promise<T> {
    const turn = tail.then(async () => {
      if (lastSentAt !== null) {
        const idle = now() - lastSentAt;
        if (idle >= QUIET_SPELL_MS) pacer = createSendPacer(random);
        else {
          const remaining = pacer.next() - idle;
          if (remaining > 0) await wait(remaining);
        }
      }
      try {
        return await send();
      } finally {
        lastSentAt = now();
      }
    });
    tail = turn.catch(() => undefined);
    return turn;
  };
}

export const sendPaced = createWhatsAppLane();
