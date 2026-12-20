import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
import { withSession } from "@/test/apiTestUtils";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth", async (orig) => ({ ...(await orig<object>()), login: vi.fn() }));

import { POST } from "./route";
import { POST as RETURN } from "../../../return/route";
import { login } from "@/lib/auth";

const adminUser = { id: "a1", phone: "842217064", name: "Ben", sessionVersion: 1 };
const customer = { id: "c1", phone: "841111111", name: "Maria", sessionVersion: 3 };
const as = (u: { id: string; phone: string; name: string }, extra: object = {}) => ({ user: u, ...extra });
const actAs = (id = "c1") => POST(new Request(`http://localhost/api/admin/customers/${id}/act-as`, { method: "POST" }), { params: Promise.resolve({ id }) });

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(login).mockReset();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_PHONES", "842217064");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
  prismaMock.user.findUnique.mockImplementation((async ({ where }: { where: { id: string } }) =>
    ({ a1: adminUser, c1: customer } as Record<string, unknown>)[where.id] ?? null) as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/admin/customers/[id]/act-as", () => {
  it("opens the customer's account for an admin, saying who the admin is", async () => {
    const res = await withSession(as({ id: "a1", phone: "842217064", name: "Ben" }), actAs);
    expect(res.status).toBe(200);
    expect(login).toHaveBeenCalledWith(customer, expect.objectContaining({ id: "a1", phone: "842217064", sv: 1 }));
  });

  it("never lets a customer in, nor anyone logged out", async () => {
    expect((await withSession(as({ id: "c2", phone: "843333333", name: "B" }), actAs)).status).toBe(401);
    expect((await withSession(null, actAs)).status).toBe(401);
    expect(login).not.toHaveBeenCalled();
  });

  it("answers 404 for a customer that doesn't exist, and off the shared app", async () => {
    expect((await withSession(as({ id: "a1", phone: "842217064", name: "Ben" }), () => actAs("nope"))).status).toBe(404);
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect((await withSession(as({ id: "a1", phone: "842217064", name: "Ben" }), actAs)).status).toBe(404);
  });

  it("lets an admin already acting as one customer move to another, as themselves", async () => {
    const acting = as({ id: "c9", phone: "849999999", name: "X" }, { admin: { id: "a1", phone: "842217064", name: "Ben", sv: 1, since: Date.now() } });
    expect((await withSession(acting, actAs)).status).toBe(200);
    expect(login).toHaveBeenCalledWith(customer, expect.objectContaining({ id: "a1" }));
  });
});

describe("POST /api/admin/return", () => {
  it("logs the admin back in as themselves", async () => {
    const acting = as({ id: "c1", phone: "841111111", name: "Maria" }, { admin: { id: "a1", phone: "842217064", name: "Ben", sv: 1, since: Date.now() } });
    expect((await withSession(acting, RETURN)).status).toBe(200);
    expect(login).toHaveBeenCalledWith(adminUser);
  });

  it("refuses anyone who isn't acting as a customer", async () => {
    expect((await withSession(as({ id: "c1", phone: "841111111", name: "Maria" }), RETURN)).status).toBe(401);
    expect(login).not.toHaveBeenCalled();
  });
});
