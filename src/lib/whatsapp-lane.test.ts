import { describe, it, expect, vi } from "vitest";
import { createWhatsAppLane, QUIET_SPELL_MS } from "./whatsapp-lane";
import { SEND_GAP_MIN_MS, SEND_GAP_MAX_MS, BREAK_MIN_MS, BREAK_EVERY_MAX } from "./whatsapp-pacing";

/** A lane on a fake clock whose waits move the clock on. */
function fakeLane(random = () => 0) {
  let clock = 1_000_000;
  const waits: number[] = [];
  const sendPaced = createWhatsAppLane({
    now: () => clock,
    wait: async (ms) => { waits.push(ms); clock += ms; },
    random,
  });
  return { sendPaced, waits, advance: (ms: number) => { clock += ms; } };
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
});
