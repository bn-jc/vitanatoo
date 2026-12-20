import { describe, it, expect, beforeEach, vi } from "vitest";
import bcrypt from "bcryptjs";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: vi.fn(() => true) }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeUser } from "@/test/fixtures";
import { POST } from "./route";

const sessionUser = { id: "u1", phone: "841234567", name: "Ana", role: "USER" };
const post = (body: unknown, session: unknown = { user: sessionUser }) =>
  withSession(session as never, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));

beforeEach(() => {
  resetPrismaMock();
  vi.unstubAllEnvs();
});

describe("POST /api/auth/password", () => {
  it("returns 401 with no session", async () => {
    expect((await post({ currentPassword: "a", newPassword: "bbbbbb" }, null)).status).toBe(401);
  });

  it("404s on the shared app, which has no passwords", async () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    expect((await post({ currentPassword: "old-password", newPassword: "new-password" })).status).toBe(404);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("rejects a new password shorter than 6 characters", async () => {
    expect((await post({ currentPassword: "old-password", newPassword: "123" })).status).toBe(400);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("rejects a wrong current password", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ password: await bcrypt.hash("old-password", 4) }));
    const res = await post({ currentPassword: "wrong", newPassword: "new-password" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("A palavra-passe atual está incorreta.");
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("stores the new password hashed", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ id: "u1", password: await bcrypt.hash("old-password", 4) }));
    prismaMock.user.update.mockResolvedValue(makeUser());
    expect((await post({ currentPassword: "old-password", newPassword: "new-password" })).status).toBe(200);
    const { data } = prismaMock.user.update.mock.calls[0][0];
    expect(await bcrypt.compare("new-password", data.password as string)).toBe(true);
    // Logs out every other device.
    expect(data.sessionVersion).toEqual({ increment: 1 });
  });
});
