import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { DEFAULT_CONFIG } from "@/lib/config-defaults";
import { GET } from "./route";

beforeEach(() => resetPrismaMock());

describe("GET /api/config", () => {
  it("returns DB-configured support contact values", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([
      { key: "support_email", value: "help@vitana.rsvp" },
      { key: "support_msisdn", value: "841234567" },
    ] as never);
    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ support_email: "help@vitana.rsvp", support_msisdn: "841234567" });
  });

  it("falls back to defaults for missing keys", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    const res = await GET();
    await expect(res.json()).resolves.toEqual({
      support_email: DEFAULT_CONFIG.support_email,
      support_msisdn: DEFAULT_CONFIG.support_msisdn,
    });
  });

  it("fails open with defaults (still 200) on a database error", async () => {
    prismaMock.platformConfig.findMany.mockRejectedValue(new Error("db down"));
    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      support_email: DEFAULT_CONFIG.support_email,
      support_msisdn: DEFAULT_CONFIG.support_msisdn,
    });
  });
});
