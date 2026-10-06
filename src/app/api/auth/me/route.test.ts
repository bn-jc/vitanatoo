import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession } from "@/test/apiTestUtils";
import { GET } from "./route";
import { logError } from "@/lib/logger";

beforeEach(() => resetPrismaMock());

const sessionUser = { id: "u1", phone: "841234567", name: "Ana", role: "USER" };

describe("GET /api/auth/me", () => {
  it("returns 401 with user:null when there is no session", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ user: null });
  });

  it("returns 401 with user:null when the session's user no longer exists in the db", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(401);
  });

  it("returns 200 with the current db user when the session is valid", async () => {
    prismaMock.user.findUnique.mockResolvedValue(sessionUser as never);
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ user: sessionUser });
  });

  it("falls back to the session's own user data if the db query throws", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ user: sessionUser });
    expect(logError).toHaveBeenCalledWith("Auth me", expect.any(Error));
  });
});
