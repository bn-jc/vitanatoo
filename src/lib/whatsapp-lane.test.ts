import { describe, it, expect, vi } from "vitest";
import { createWhatsAppLane, QUIET_SPELL_MS, WhatsAppBusyError } from "./whatsapp-lane";
import { SEND_GAP_MIN_MS, SEND_GAP_MAX_MS, BREAK_MIN_MS, BREAK_EVERY_MAX } from "./whatsapp-pacing";

/** A lane on a fake clock whose waits move the clock on; give-up timers fire only from fireTimers(). */
function fakeLane(random = () => 0) {
  let clock = 1_000_000;
  const waits: number[] = [];
  const timers = new Set<() => void>();
  const sendPaced = createWhatsAppLane({
    now: () => clock,
    wait: async (ms) => { waits.push(ms); clock += ms; },
    random,
    schedule: (_ms, fn) => { timers.add(fn); return () => timers.delete(fn); },
  });
  const fireTimers = () => { for (const fn of [...timers]) { timers.delete(fn); fn(); } };
  return { sendPaced, waits, advance: (ms: number) => { clock += ms; }, fireTimers };
}

describe("createWhatsAppLane", () => {
  it("sends a lone message straight away", async () => {
    const { sendPaced, waits } = fakeLane();
    expect(await sendPaced(async () => "sent")).toBe("sent");
    expect(waits).toEqual([]);
  });

  it("spaces out sends that arrive together, one at a time, a random gap apart", async () => {
    const { sendPaced, waits } = fakeLane(Math.random);
    const order: string[] = [];
    const sends = ["a", "b", "c"].map((name) => sendPaced(async () => { order.push(name); }));
    await Promise.all(sends);

    expect(order).toEqual(["a", "b", "c"]);
    expect(waits).toHaveLength(2);
    for (const ms of waits) {
      expect(ms).toBeGreaterThanOrEqual(SEND_GAP_MIN_MS);
      expect(ms).toBeLessThanOrEqual(SEND_GAP_MAX_MS);
    }
  });

  it("only waits for what's left of the gap since the last send", async () => {
    const { sendPaced, waits, advance } = fakeLane(); // random 0: gaps of SEND_GAP_MIN_MS
    await sendPaced(async () => {});
    advance(5_000);
    await sendPaced(async () => {});
    expect(waits).toEqual([SEND_GAP_MIN_MS - 5_000]);
  });

  it("doesn't wait after a quiet spell", async () => {
    const { sendPaced, waits, advance } = fakeLane();
    await sendPaced(async () => {});
    advance(QUIET_SPELL_MS);
    await sendPaced(async () => {});
    expect(waits).toEqual([]);
  });

  it("takes a longer break every so often in a long run", async () => {
    const { sendPaced, waits } = fakeLane(Math.random);
    await Promise.all(Array.from({ length: BREAK_EVERY_MAX + 1 }, () => sendPaced(async () => {})));
    expect(waits.some((ms) => ms >= BREAK_MIN_MS)).toBe(true);
  });

  it("keeps going after a send that fails, still spacing the next one", async () => {
    const { sendPaced, waits } = fakeLane();
    const failing = sendPaced(async () => { throw new Error("boom"); });
    const next = sendPaced(vi.fn().mockResolvedValue("ok"));
    await expect(failing).rejects.toThrow("boom");
    expect(await next).toBe("ok");
    expect(waits).toEqual([SEND_GAP_MIN_MS]);
  });

  describe("with maxWaitMs", () => {
    it("refuses at once, sending nothing, when its gap would take longer, and keeps that gap for the retry", async () => {
      // random ~1: every gap the longest normal one, so the 2nd needs SEND_GAP_MAX_MS.
      const { sendPaced, waits, advance } = fakeLane(() => 0.9999999);
      await sendPaced(async () => {});
      const send = vi.fn().mockResolvedValue("sent");

      const refused = sendPaced(send, { maxWaitMs: 10_000 });
      await expect(refused).rejects.toBeInstanceOf(WhatsAppBusyError);
      await refused.catch((error: WhatsAppBusyError) => expect(error.retryAfterMs).toBe(SEND_GAP_MAX_MS));
      expect(send).not.toHaveBeenCalled();

      advance(SEND_GAP_MAX_MS - 5_000);
      expect(await sendPaced(send, { maxWaitMs: 10_000 })).toBe("sent");
      expect(waits).toEqual([5_000]);
    });

    it("gives up while still in line behind slow sends, and is then skipped, never sent", async () => {
      const { sendPaced, fireTimers } = fakeLane();
      let finishFirst!: () => void;
      const first = sendPaced(() => new Promise<void>((resolve) => { finishFirst = resolve; }));
      await Promise.resolve();
      const send = vi.fn();
      const waiting = sendPaced(send, { maxWaitMs: 60_000 });

      fireTimers();
      await expect(waiting).rejects.toBeInstanceOf(WhatsAppBusyError);
      finishFirst();
      await first;
      await sendPaced(async () => {});
      expect(send).not.toHaveBeenCalled();
    });

    it("isn't told busy once its turn has begun, so it's never sent after a refusal", async () => {
      const { sendPaced, fireTimers } = fakeLane();
      let finish!: (value: string) => void;
      const sending = sendPaced(() => new Promise<string>((resolve) => { finish = resolve; }), { maxWaitMs: 60_000 });
      await Promise.resolve();
      await Promise.resolve();
      fireTimers();
      finish("sent");
      expect(await sending).toBe("sent");
    });
  });
});
