import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { loginLockMinutesLeft, recordFailedLogin, LOGIN_MAX_FAILURES } from "./login-lockout";

beforeEach(() => resetPrismaMock());

describe("loginLockMinutesLeft", () => {
  const now = new Date("2026-06-15T12:00:00Z").getTime();
  it("is 0 when there's no lock, or it has run out", () => {
    expect(loginLockMinutesLeft({ loginLockedUntil: null }, now)).toBe(0);
    expect(loginLockMinutesLeft({ loginLockedUntil: new Date(now - 1) }, now)).toBe(0);
  });
  it("rounds what's left up to whole minutes", () => {
    expect(loginLockMinutesLeft({ loginLockedUntil: new Date(now + 61 * 1000) }, now)).toBe(2);
  });
});

describe("recordFailedLogin", () => {
  it("only counts the failure below the limit", async () => {
    prismaMock.user.update.mockResolvedValue({ failedLoginAttempts: LOGIN_MAX_FAILURES - 1 } as never);
    expect(await recordFailedLogin("u1")).toBe(0);
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
  });
  it("locks for 15 minutes at the limit and starts the count over", async () => {
    prismaMock.user.update.mockResolvedValue({ failedLoginAttempts: LOGIN_MAX_FAILURES } as never);
    expect(await recordFailedLogin("u1")).toBe(15);
    expect(prismaMock.user.update).toHaveBeenLastCalledWith({
      where: { id: "u1" }, data: { failedLoginAttempts: 0, loginLockedUntil: expect.any(Date) },
    });
  });
});
