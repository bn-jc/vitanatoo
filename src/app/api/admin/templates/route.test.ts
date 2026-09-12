import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { TEMPLATES } from "@/lib/templates";
import { GET, POST } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };
const userSession = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };

beforeEach(() => resetPrismaMock());

describe("GET /api/admin/templates", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => GET());
    expect(res.status).toBe(403);
  });

  it("returns all templates with default metadata and usage popularity", async () => {
    prismaMock.invitation.groupBy.mockResolvedValue([{ templateId: "vitana", _count: { id: 5 } }] as never);
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.templates).toHaveLength(TEMPLATES.length);
    expect(json.popularity.vitana).toBe(5);
    expect(json.metadata.vitana).toEqual({ isActive: true, isPremium: false });
  });

  it("reflects a persisted isActive:false override in the metadata", async () => {
    prismaMock.invitation.groupBy.mockResolvedValue([]);
    prismaMock.platformConfig.findMany.mockResolvedValue([{ key: "template:vitana:isActive", value: "false" }] as never);
    const res = await withSession(adminSession, () => GET());
    const json = await res.json();
    expect(json.metadata.vitana.isActive).toBe(false);
  });

  it("returns 500 on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.groupBy.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(500);
  });
});

describe("POST /api/admin/templates", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { templateId: "vitana", isActive: false } })));
    expect(res.status).toBe(403);
  });

  it("returns 400 when templateId is missing", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { isActive: false } })));
    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown templateId", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { templateId: "does-not-exist", isActive: false } })));
    expect(res.status).toBe(404);
  });

  it("persists an isActive change and returns the resulting settings", async () => {
    prismaMock.platformConfig.upsert.mockResolvedValue({} as never);
    prismaMock.platformConfig.findMany.mockResolvedValue([{ key: "template:vitana:isActive", value: "false" }] as never);
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { templateId: "vitana", isActive: false } })));
    expect(res.status).toBe(200);
    expect(prismaMock.platformConfig.upsert).toHaveBeenCalledWith({
      where: { key: "template:vitana:isActive" },
      update: { value: "false" },
      create: { key: "template:vitana:isActive", value: "false" },
    });
    const json = await res.json();
    expect(json.settings.isActive).toBe(false);
  });

  it("only persists the fields that were actually provided", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { templateId: "vitana" } })));
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
  });

  it("returns 500 on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.platformConfig.upsert.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { templateId: "vitana", isActive: false } })));
    expect(res.status).toBe(500);
  });
});
