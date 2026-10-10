import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams, uniqueIp } from "@/test/apiTestUtils";
import { POST } from "./route";

const PHONE = "Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36";

function open(userAgent: string | null = PHONE, ip = uniqueIp()) {
  const headers: Record<string, string> = { "x-forwarded-for": ip };
  if (userAgent) headers["user-agent"] = userAgent;
  return POST(makeRequest("http://localhost/api/guests/g1/opened", { method: "POST", headers }), makeParams({ id: "g1" }));
}

beforeEach(() => {
  resetPrismaMock();
  prismaMock.guest.updateMany.mockResolvedValue({ count: 1 });
});

describe("POST /api/guests/[id]/opened", () => {
  it("counts the guest's visit and when it was", async () => {
    const res = await withSession(null, () => open());
    expect(res.status).toBe(204);
    expect(prismaMock.guest.updateMany).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { openedCount: { increment: 1 }, lastOpenedAt: expect.any(Date) },
    });
  });

  it("doesn't count the owner checking a guest's link", async () => {
    await withSession({ user: { id: "owner", phone: "841234567", name: "Ana" } }, () => open());
    expect(prismaMock.guest.updateMany).not.toHaveBeenCalled();
  });

  it("doesn't count bots or a request without a user agent", async () => {
    await withSession(null, () => open("WhatsApp/2.23.20.0 A"));
    await withSession(null, () => open("Mozilla/5.0 HeadlessChrome/141.0.0.0"));
    await withSession(null, () => open(null));
    expect(prismaMock.guest.updateMany).not.toHaveBeenCalled();
  });

  it("limits how often one address can count", async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 10; i++) expect((await withSession(null, () => open(PHONE, ip))).status).toBe(204);
    expect((await withSession(null, () => open(PHONE, ip))).status).toBe(429);
  });
});
