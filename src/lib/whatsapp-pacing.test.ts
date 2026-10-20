import { describe, it, expect } from "vitest";
import {
  humanSendGaps,
  SEND_GAP_MIN_MS,
  SEND_GAP_MAX_MS,
  BREAK_MIN_MS,
  BREAK_MAX_MS,
  BREAK_EVERY_MAX,
} from "./whatsapp-pacing";

describe("humanSendGaps", () => {
  it("has one gap between each pair of messages, none for a single message", () => {
    expect(humanSendGaps(0)).toEqual([]);
    expect(humanSendGaps(1)).toEqual([]);
    expect(humanSendGaps(5)).toHaveLength(4);
  });

  it("keeps every gap within the normal or the break range", () => {
    for (let run = 0; run < 20; run++) {
      for (const gap of humanSendGaps(60)) {
        const normal = gap >= SEND_GAP_MIN_MS && gap <= SEND_GAP_MAX_MS;
        const pause = gap >= BREAK_MIN_MS && gap <= BREAK_MAX_MS;
        expect(normal || pause).toBe(true);
      }
    }
  });

  it("takes a longer break at least every BREAK_EVERY_MAX messages", () => {
    const gaps = humanSendGaps(100);
    let sinceBreak = 0;
    for (const gap of gaps) {
      sinceBreak = gap >= BREAK_MIN_MS ? 0 : sinceBreak + 1;
      expect(sinceBreak).toBeLessThan(BREAK_EVERY_MAX);
    }
  });

  it("varies the gaps rather than repeating one fixed delay", () => {
    expect(new Set(humanSendGaps(20)).size).toBeGreaterThan(5);
  });

  it("uses the min/max bounds at the ends of the random range", () => {
    expect(humanSendGaps(3, () => 0)).toEqual([SEND_GAP_MIN_MS, SEND_GAP_MIN_MS]);
    expect(humanSendGaps(3, () => 0.9999999)).toEqual([SEND_GAP_MAX_MS, SEND_GAP_MAX_MS]);
  });
});
