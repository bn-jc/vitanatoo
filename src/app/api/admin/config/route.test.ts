import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/email", () => ({ notifyAdmins: vi.fn().mockResolvedValue(undefined) }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { DEFAULT_CONFIG } from "@/lib/config-defaults";
import { notifyAdmins } from "@/lib/email";
import { GET, PUT } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };
const userSession = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(notifyAdmins).mockClear();
});

describe("GET /api/admin/config", () => {
  it("returns only the payment-display subset for an unauthenticated request", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    const res = await withSession(null, () => GET(makeRequest("http://localhost/x")));
    const json = await res.json();
    expect(Object.keys(json).sort()).toEqual(
      ["mpesa_number", "emola_number", "mkesh_number", "mpesa_name", "price_tier1", "price_tier2", "price_tier3", "tier1_max_guests", "tier2_max_guests", "grace_period_hours"].sort()
    );
  });

  it("returns only the payment-display subset for a plain USER session too", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    const res = await withSession(userSession, () => GET(makeRequest("http://localhost/x")));
    const json = await res.json();
    expect(json.admin_notify_emails).toBeUndefined();
  });

  it("returns the full merged config for ADMIN", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([{ key: "support_email", value: "custom@x.com" }] as never);
    const res = await withSession(adminSession, () => GET(makeRequest("http://localhost/x")));
    const json = await res.json();
    expect(json.support_email).toBe("custom@x.com");
    expect(json.mpesa_number).toBe(DEFAULT_CONFIG.mpesa_number);
  });

  it("returns 500 and logs on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.platformConfig.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => GET(makeRequest("http://localhost/x")));
    expect(res.status).toBe(500);
  });
});

describe("PUT /api/admin/config", () => {
  it("returns 403 for a non-admin/accounting session", async () => {
    const res = await withSession(userSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { support_email: "x@y.com" } })));
    expect(res.status).toBe(403);
  });

  it("ignores unknown keys", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { not_a_real_key: "x" } })));
    expect(res.status).toBe(200);
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
  });

  it("skips updating (and doesn't notify) a key whose value hasn't changed", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([{ key: "support_email", value: "same@x.com" }] as never);
    await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { support_email: "same@x.com" } })));
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
    expect(notifyAdmins).not.toHaveBeenCalled();
  });

  it("upserts and notifies admins for a changed value", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([{ key: "support_email", value: "old@x.com" }] as never);
    prismaMock.platformConfig.upsert.mockResolvedValue({} as never);
    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { support_email: "new@x.com" } })));
    expect(res.status).toBe(200);
    expect(prismaMock.platformConfig.upsert).toHaveBeenCalledWith({
      where: { key: "support_email" },
      update: { value: "new@x.com" },
      create: { key: "support_email", value: "new@x.com" },
    });
    expect(notifyAdmins).toHaveBeenCalled();
  });

  it("returns 500 and logs on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.platformConfig.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { support_email: "x@y.com" } })));
    expect(res.status).toBe(500);
  });
});
