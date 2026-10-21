import { describe, it, expect } from "vitest";
import { inWhatsAppLane } from "./whatsapp-lane";

describe("inWhatsAppLane", () => {
  it("starts a batch only once the one before it has finished, even if that one failed", async () => {
    const order: string[] = [];
    let finishFirst!: () => void;
    const first = inWhatsAppLane(() => new Promise<void>((resolve) => {
      order.push("first start");
      finishFirst = () => { order.push("first end"); resolve(); };
    }).then(() => { throw new Error("boom"); }));
    const second = inWhatsAppLane(async () => { order.push("second"); return 2; });

    await Promise.resolve();
    expect(order).toEqual(["first start"]);
    finishFirst();
    await expect(first).rejects.toThrow("boom");
    expect(await second).toBe(2);
    expect(order).toEqual(["first start", "first end", "second"]);
  });
});
