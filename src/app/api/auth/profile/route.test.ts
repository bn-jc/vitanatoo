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

  it("updates the name and answers only with the profile's own fields", async () => {
    prismaMock.user.update.mockResolvedValue(makeUser({ name: "New Name" }));
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "New Name" } })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user.name).toBe("New Name");
    expect(prismaMock.user.update.mock.calls[0][0].select).toEqual({ id: true, phone: true, name: true, email: true });
  });

  it("sanitizes the name to strip HTML/script content", async () => {
    prismaMock.user.update.mockResolvedValue(makeUser());
    await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "<script>x</script>Ana" } })));
    const updateCall = prismaMock.user.update.mock.calls[0][0];
    expect(updateCall.data.name).toBe("xAna");
  });

  it("returns 400 for an invalid email", async () => {
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { email: "not-an-email" } })));
    expect(res.status).toBe(400);
  });

  it("updates the email", async () => {
    prismaMock.user.update.mockResolvedValue(makeUser({ email: "ana@example.com" }));
    await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { email: "ana@example.com" } })));
    const updateCall = prismaMock.user.update.mock.calls[0][0];
    expect(updateCall.data.email).toBe("ana@example.com");
  });

  it("clears the email when set to an empty string", async () => {
    prismaMock.user.update.mockResolvedValue(makeUser({ email: null }));
    await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { email: "" } })));
    const updateCall = prismaMock.user.update.mock.calls[0][0];
    expect(updateCall.data.email).toBeNull();
  });

  it("returns 500 on a database error", async () => {
    prismaMock.user.update.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { name: "New Name" } })));
    expect(res.status).toBe(500);
  });
});
