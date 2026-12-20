import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock } from "@/test/prismaMock";
import { withSession } from "@/test/apiTestUtils";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { adminPhones, isAdminSecret, requireAdmin } from "./admin-auth";

const req = (headers: Record<string, string> = {}) => new Request("http://localhost/api/admin/customers", { headers });

beforeEach(() => {
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
});
afterEach(() => vi.unstubAllEnvs());

describe("admin secret (scripts)", () => {
  it("knows the secret, and nothing else", () => {
    expect(isAdminSecret("s3cret")).toBe(true);
    expect(isAdminSecret("s3cre")).toBe(false);
    vi.stubEnv("ADMIN_SECRET", "");
    expect(isAdminSecret("")).toBe(false);
  });

  it("lets in the secret as a bearer, and nothing else", async () => {
    expect(await requireAdmin(req({ authorization: "Bearer s3cret" }))).toBeNull();
    expect((await requireAdmin(req()))?.status).toBe(401);
    expect((await requireAdmin(req({ authorization: "Bearer wrong" })))?.status).toBe(401);
    // The old /admin sign-in cookie is gone: it lets nobody in.
    expect((await requireAdmin(req({ cookie: "admin_session=anything" })))?.status).toBe(401);
  });

  it("doesn't exist off the shared app, and lets nobody in by secret when none is set", async () => {
    vi.stubEnv("ADMIN_SECRET", "");
    expect((await requireAdmin(req({ authorization: "Bearer " })))?.status).toBe(401);
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect((await requireAdmin(req({ authorization: "Bearer s3cret" })))?.status).toBe(404);
  });
});

describe("admin accounts (ADMIN_PHONES)", () => {
  const as = (phone: string) => ({ user: { id: "u1", phone, name: "X" } });

  it("reads the admin numbers, as stored", () => {
    vi.stubEnv("ADMIN_PHONES", "84 990 2174, +258 841111111, nonsense");
    expect(adminPhones()).toEqual(["849902174", "841111111"]);
  });

  it("lets in an account logged in with an admin number, without the secret", async () => {
    vi.stubEnv("ADMIN_PHONES", "849902174");
    vi.stubEnv("ADMIN_SECRET", "");
    expect(await withSession(as("849902174"), () => requireAdmin(req()))).toBeNull();
  });

  it("never lets in a customer whose number isn't listed", async () => {
    vi.stubEnv("ADMIN_PHONES", "849902174");
    expect((await withSession(as("841234567"), () => requireAdmin(req())))?.status).toBe(401);
    vi.stubEnv("ADMIN_PHONES", "");
    expect((await withSession(as("849902174"), () => requireAdmin(req())))?.status).toBe(401);
  });
});
