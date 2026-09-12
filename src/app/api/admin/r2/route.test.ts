import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({
  r2: { send: vi.fn() },
  R2_BUCKET: "test-bucket",
  getR2Key: vi.fn((url: string | null) => {
    if (!url) return null;
    return url.startsWith("https://cdn.example.com/") ? url.replace("https://cdn.example.com/", "") : null;
  }),
  deleteR2Asset: vi.fn().mockResolvedValue(undefined),
}));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { r2, deleteR2Asset } from "@/lib/r2";
import { GET, POST, DELETE } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };
const userSession = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };
// r2.send's real type (S3Client's overloaded generic method) doesn't infer
// well through vi.mocked for a plain vi.fn() mock — cast to a simple mock fn.
const r2SendMock = r2.send as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetPrismaMock();
  r2SendMock.mockReset();
  vi.mocked(deleteR2Asset).mockClear();
});

describe("GET /api/admin/r2 (audit)", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => GET());
    expect(res.status).toBe(403);
  });

  it("classifies files referenced by an invitation as active, others as orphans", async () => {
    r2SendMock.mockResolvedValue({
      Contents: [
        { Key: "used.jpg", Size: 100 },
        { Key: "orphan.jpg", Size: 200 },
      ],
      IsTruncated: false,
    });
    prismaMock.invitation.findMany.mockResolvedValue([
      makeInvitation({ brideImage: "https://cdn.example.com/used.jpg" }),
    ]);

    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.metrics.totalFiles).toBe(2);
    expect(json.metrics.totalSize).toBe(300);
    expect(json.metrics.orphanCount).toBe(1);
    expect(json.metrics.orphanSize).toBe(200);
    expect(json.orphans[0].key).toBe("orphan.jpg");
  });

  it("paginates across multiple R2 list pages", async () => {
    r2SendMock
      .mockResolvedValueOnce({ Contents: [{ Key: "a.jpg", Size: 10 }], IsTruncated: true, NextContinuationToken: "p2" })
      .mockResolvedValueOnce({ Contents: [{ Key: "b.jpg", Size: 20 }], IsTruncated: false });
    prismaMock.invitation.findMany.mockResolvedValue([]);

    const res = await withSession(adminSession, () => GET());
    const json = await res.json();
    expect(json.metrics.totalFiles).toBe(2);
    expect(r2SendMock).toHaveBeenCalledTimes(2);
  });

  it("returns 500 on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    r2SendMock.mockRejectedValue(new Error("R2 down"));
    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(500);
  });
});

describe("POST /api/admin/r2 (delete specific keys)", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { keys: ["a.jpg"] } })));
    expect(res.status).toBe(403);
  });

  it("returns 400 when keys is missing or not an array", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} })));
    expect(res.status).toBe(400);
  });

  it("deletes each key and returns the count", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { keys: ["a.jpg", "b.jpg"] } })));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ success: true, deletedCount: 2 });
    expect(deleteR2Asset).toHaveBeenCalledTimes(2);
  });

  it("skips falsy keys without counting them", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { keys: ["a.jpg", "", null] } })));
    const json = await res.json();
    expect(json.deletedCount).toBe(1);
  });

  it("returns 500 if a deletion throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteR2Asset).mockRejectedValueOnce(new Error("S3 down"));
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { keys: ["a.jpg"] } })));
    expect(res.status).toBe(500);
  });
});

describe("DELETE /api/admin/r2 (clean all orphans)", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => DELETE());
    expect(res.status).toBe(403);
  });

  it("deletes every orphaned key and returns the count", async () => {
    r2SendMock.mockResolvedValue({
      Contents: [{ Key: "used.jpg", Size: 100 }, { Key: "orphan.jpg", Size: 200 }],
      IsTruncated: false,
    });
    prismaMock.invitation.findMany.mockResolvedValue([makeInvitation({ brideImage: "https://cdn.example.com/used.jpg" })]);

    const res = await withSession(adminSession, () => DELETE());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ success: true, deletedCount: 1 });
    expect(deleteR2Asset).toHaveBeenCalledTimes(1);
  });

  it("returns 500 on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    r2SendMock.mockRejectedValue(new Error("R2 down"));
    const res = await withSession(adminSession, () => DELETE());
    expect(res.status).toBe(500);
  });
});
