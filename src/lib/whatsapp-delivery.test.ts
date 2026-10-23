import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));

import { extractDeliveryFailures, recordDeliveryFailure } from "./whatsapp-delivery";

const statusesBody = (statuses: object[]) => ({ entry: [{ changes: [{ value: { statuses } }] }] });

beforeEach(() => {
  resetPrismaMock();
});

describe("extractDeliveryFailures", () => {
  it("keeps only the failed statuses, with Meta's reason", () => {
    const body = statusesBody([
      { id: "wamid.ok", status: "delivered" },
      { id: "wamid.read", status: "read" },
      { id: "wamid.bad", status: "failed", errors: [{ code: 131026, title: "Message undeliverable" }] },
    ]);
    expect(extractDeliveryFailures(body)).toEqual([{ messageId: "wamid.bad", reason: "131026 Message undeliverable" }]);
  });

  it("copes with a failure without details, and with bodies that aren't statuses", () => {
    expect(extractDeliveryFailures(statusesBody([{ id: "wamid.x", status: "failed" }]))).toEqual([{ messageId: "wamid.x", reason: "unknown" }]);
    expect(extractDeliveryFailures(null)).toEqual([]);
    expect(extractDeliveryFailures({ entry: [{ changes: [{ value: { messages: [] } }] }] })).toEqual([]);
  });
});

describe("recordDeliveryFailure", () => {
  it("turns the logged message to FAILED, so the guest shows under Falhou", async () => {
    prismaMock.sentMessage.updateMany.mockResolvedValue({ count: 1 });
    expect(await recordDeliveryFailure({ messageId: "wamid.bad", reason: "131026" })).toBe(true);
    expect(prismaMock.sentMessage.updateMany).toHaveBeenCalledWith({ where: { messageId: "wamid.bad" }, data: { status: "FAILED" } });
  });

  it("says so for a message it never logged, and never throws", async () => {
    prismaMock.sentMessage.updateMany.mockResolvedValue({ count: 0 });
    expect(await recordDeliveryFailure({ messageId: "wamid.other", reason: "x" })).toBe(false);
    prismaMock.sentMessage.updateMany.mockRejectedValue(new Error("db down"));
    expect(await recordDeliveryFailure({ messageId: "wamid.bad", reason: "x" })).toBe(false);
  });
});
