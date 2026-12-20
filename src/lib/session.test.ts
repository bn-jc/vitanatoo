import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
let cookieValue: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieValue ? { value: cookieValue } : undefined) }),
}));

import { encrypt, type SessionPayload } from "./auth";
import { getSession, isSessionCurrent } from "./session";

const user = { id: "u1", phone: "841234567", name: "Ana" };
const session = (sv?: number) => ({ user, expires: new Date(), ...(sv === undefined ? {} : { sv }) }) as SessionPayload;

beforeEach(() => {
  resetPrismaMock();
  cookieValue = undefined;
  delete process.env.VITANA_TEST_SESSION;
});
afterEach(() => vi.restoreAllMocks());

describe("isSessionCurrent", () => {
  it("accepts a session signed under the account's current version", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 2 } as never);
    expect(await isSessionCurrent(session(2))).toBe(true);
  });

  it("rejects one from before a password change or reset", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 3 } as never);
    expect(await isSessionCurrent(session(2))).toBe(false);
  });

  it("treats a cookie from before versions existed as version 0", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 0 } as never);
    expect(await isSessionCurrent(session())).toBe(true);
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 1 } as never);
    expect(await isSessionCurrent(session())).toBe(false);
  });

  it("rejects a session whose account no longer exists", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    expect(await isSessionCurrent(session(0))).toBe(false);
  });
});

describe("getSession", () => {
  it("returns a valid, current session from the cookie", async () => {
    cookieValue = await encrypt(session(1));
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 1 } as never);
    expect((await getSession())?.user).toEqual(user);
  });

  it("returns null for a stolen cookie once the password has been changed", async () => {
    cookieValue = await encrypt(session(1));
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 2 } as never);
    expect(await getSession()).toBeNull();
  });

  it("returns null with no cookie, without touching the database", async () => {
    expect(await getSession()).toBeNull();
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns null (logged out) rather than throwing when the database is down", async () => {
    cookieValue = await encrypt(session(0));
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    expect(await getSession()).toBeNull();
  });
});

describe("an admin acting as a customer", () => {
  const admin = { id: "a1", phone: "842217064", name: "Ben", sv: 1, since: Date.now() };
  const acting = (over: Partial<typeof admin> = {}) => ({ user, expires: new Date(), sv: 2, admin: { ...admin, ...over } }) as SessionPayload;
  const rows = (adminRow: { sessionVersion: number; phone: string } | null) =>
    prismaMock.user.findUnique.mockImplementation((async ({ where }: { where: { id: string } }) =>
      (where.id === "u1" ? { sessionVersion: 2 } : adminRow)) as never);

  beforeEach(() => vi.stubEnv("ADMIN_PHONES", "842217064"));
  afterEach(() => vi.unstubAllEnvs());

  it("holds while the admin is still an admin and still logged in as themselves", async () => {
    rows({ sessionVersion: 1, phone: "842217064" });
    expect(await isSessionCurrent(acting())).toBe(true);
  });

  it("ends when the admin's number leaves ADMIN_PHONES", async () => {
    rows({ sessionVersion: 1, phone: "842217064" });
    vi.stubEnv("ADMIN_PHONES", "849902174");
    expect(await isSessionCurrent(acting())).toBe(false);
  });

  it("ends when the admin's own sessions are ended, or the admin is gone", async () => {
    rows({ sessionVersion: 2, phone: "842217064" });
    expect(await isSessionCurrent(acting())).toBe(false);
    rows(null);
    expect(await isSessionCurrent(acting())).toBe(false);
  });

  it("ends after 8 hours", async () => {
    rows({ sessionVersion: 1, phone: "842217064" });
    expect(await isSessionCurrent(acting({ since: Date.now() - 9 * 60 * 60 * 1000 }))).toBe(false);
  });

  it("ends with the customer's own sessions too", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ sessionVersion: 5, phone: "842217064" } as never);
    expect(await isSessionCurrent(acting())).toBe(false);
  });
});
