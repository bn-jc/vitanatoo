import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeUser } from "@/test/fixtures";
import { PATCH } from "./route";

const sessionUser = { id: "u1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => resetPrismaMock());

describe("PATCH /api/auth/profile", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "New Name" } })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when the sanitized name exceeds 100 characters", async () => {
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "A".repeat(101) } })));
    expect(res.status).toBe(400);
  });

  it("updates the name and strips the password from the response", async () => {
    prismaMock.user.update.mockResolvedValue(makeUser({ name: "New Name", password: "secret-hash" }));
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "New Name" } })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user.name).toBe("New Name");
    expect(json.user.password).toBeUndefined();
  });

  it("sanitizes the name to strip HTML/script content", async () => {
    prismaMock.user.update.mockResolvedValue(makeUser());
    await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "<script>x</script>Ana" } })));
    const updateCall = prismaMock.user.update.mock.calls[0][0];
    expect(updateCall.data.name).toBe("xAna");
  });

  it("returns 500 on a database error", async () => {
    prismaMock.user.update.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "New Name" } })));
    expect(res.status).toBe(500);
  });
});
