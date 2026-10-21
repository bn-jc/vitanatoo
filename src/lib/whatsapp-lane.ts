import { createSendPacer } from "@/lib/whatsapp-pacing";

/**
 * The one line every server-side WhatsApp send to guests waits in: the
 * Messages tab's sends (POST /api/guests/[id]/notify), the replies to RSVPs
 * (several guests can confirm in the same minute, say right after the
 * invite went out), the RSVP reply queue and the automatic guest messages
 * (src/lib/guest-message-queue.ts). Sends go one at a time, each a random,
 * person-like gap after the one before (createSendPacer(): 15–45s, with a
 * longer break every 8–12), however many callers there are, since WhatsApp
 * bans numbers that send in bursts. A send after a quiet spell goes
 * straight away, so a lone confirmation is answered at once.
 */

/** After this long without a send, the next one doesn't wait and the break count starts over. */
export const QUIET_SPELL_MS = 10 * 60_000;

/**
 * Its turn wouldn't come within the caller's maxWaitMs: nothing was sent.
 * retryAfterMs is when to try again (the line is busy, or a break is due).
 */
export class WhatsAppBusyError extends Error {
  constructor(readonly retryAfterMs: number) {
    super("WhatsApp is busy sending other messages");
    this.name = "WhatsAppBusyError";
  }
}

/** How long to suggest waiting when it gave up in line, not knowing how much is ahead. */
const BUSY_IN_LINE_RETRY_MS = 30_000;

export interface PacedSendOptions {
  /**
   * For a caller holding an HTTP request open (the Messages tab): give up,
   * sending nothing, with WhatsAppBusyError, rather than wait longer than
   * this for its turn and gap.
   */
  maxWaitMs?: number;
}

export interface WhatsAppLaneOptions {
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
  /** Runs fn after ms; returns a cancel. Only swapped out by tests. */
  schedule?: (ms: number, fn: () => void) => () => void;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const setTimer = (ms: number, fn: () => void) => {
  const timer = setTimeout(fn, ms);
  return () => clearTimeout(timer);
};

export function createWhatsAppLane({ wait = sleep, now = Date.now, random = Math.random, schedule = setTimer }: WhatsAppLaneOptions = {}) {
  let tail: Promise<unknown> = Promise.resolve();
  let lastSentAt: number | null = null;
  let pacer = createSendPacer(random);
  // The gap the next send must leave, drawn once and kept until a send uses
  // it, so a caller that gives up and retries can't skip a break.
  let pendingGap: number | null = null;

  /** Runs send() once its turn comes and its gap has passed; resolves or rejects as it does. */
  return function sendPaced<T>(send: () => Promise<T>, { maxWaitMs }: PacedSendOptions = {}): Promise<T> {
    const calledAt = now();
    let gaveUp = false;
    let stopGiveUpTimer = () => {};

    const turn = tail.then(async () => {
      if (gaveUp) throw new WhatsAppBusyError(BUSY_IN_LINE_RETRY_MS);
      // Its turn has come: from here it either refuses at once or sends, so
      // the caller is never told "busy" about a message that then goes out.
      stopGiveUpTimer();
      let remaining = 0;
      if (lastSentAt !== null) {
        const idle = now() - lastSentAt;
        if (idle >= QUIET_SPELL_MS) {
          pacer = createSendPacer(random);
          pendingGap = null;
        } else {
          pendingGap ??= pacer.next();
          remaining = Math.max(pendingGap - idle, 0);
        }
      }
      if (maxWaitMs !== undefined && now() - calledAt + remaining > maxWaitMs) {
        throw new WhatsAppBusyError(remaining);
      }
      if (remaining > 0) await wait(remaining);
      pendingGap = null;
      try {
        return await send();
      } finally {
        lastSentAt = now();
      }
    });
    tail = turn.catch(() => undefined);
    if (maxWaitMs === undefined) return turn;

    // Give up while still in line, too: the ones ahead may take longer than that.
    return new Promise<T>((resolve, reject) => {
      stopGiveUpTimer = schedule(maxWaitMs, () => {
        gaveUp = true;
        reject(new WhatsAppBusyError(BUSY_IN_LINE_RETRY_MS));
      });
      turn.then(resolve, reject);
    });
  };
}

export const sendPaced = createWhatsAppLane();
