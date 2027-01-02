import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { GET, POST } from "./route";
import { PUT, DELETE } from "./[id]/route";
import { DELETE as REMOVE_ACCOUNT_PLAN } from "../customers/[id]/plan/route";
import { SAMPLE_PLANS } from "@/test/samplePlans";

const req = (method: string, body?: unknown, secret: string | null = "s3cret") =>
  new Request("http://localhost/api/admin/plans", {
    method,
    headers: { "content-type": "application/json", ...(secret ? { authorization: `Bearer ${secret}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const stored = { id: "p1", ...SAMPLE_PLANS.find((p) => p.name === "Casamento Essencial")!, createdAt: new Date(), updatedAt: new Date() };

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
});
afterEach(() => vi.unstubAllEnvs());

describe("/api/admin/plans", () => {
  it("is ours only, and doesn't exist off the shared app", async () => {
    expect((await GET(req("GET", undefined, null))).status).toBe(401);
    expect((await POST(req("POST", { name: "X", price: 1 }, "wrong"))).status).toBe(401);
    expect((await PUT(req("PUT", { price: 1 }, null), params("p1"))).status).toBe(401);
    expect((await DELETE(req("DELETE", undefined, null), params("p1"))).status).toBe(401);
    expect((await REMOVE_ACCOUNT_PLAN(req("DELETE", undefined, null), params("u1"))).status).toBe(401);
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect((await GET(req("GET"))).status).toBe(404);
    expect(prismaMock.plan.create).not.toHaveBeenCalled();
  });

  it("lists the plans in order with their customer counts", async () => {
    prismaMock.plan.findMany.mockResolvedValue([{ ...stored, _count: { users: 3, invitations: 4 } }] as never);
    const json = await (await GET(req("GET"))).json();
    expect(json.plans[0]).toMatchObject({ id: "p1", name: "Casamento Essencial", customers: 3, invitations: 4, features: expect.any(Array) });
  });

  it("creates a checked plan, and refuses a bad one", async () => {
    prismaMock.plan.create.mockImplementation((async ({ data }: { data: object }) => ({ id: "p2", ...data })) as never);
    const res = await POST(req("POST", { name: "Pequeno", price: "2 000", guestLimit: "50", eventType: "birthday" }));
    expect(res.status).toBe(201);
    expect(prismaMock.plan.create.mock.calls[0][0].data).toMatchObject({ name: "Pequeno", price: 2000, guestLimit: 50, eventType: "birthday" });
    expect((await POST(req("POST", { name: "Sem preço" }))).status).toBe(400);
  });

  it("changes only what's sent", async () => {
    prismaMock.plan.findUnique.mockResolvedValue(stored as never);
    prismaMock.plan.update.mockImplementation((async ({ data }: { data: object }) => ({ ...stored, ...data, _count: { users: 0, invitations: 0 } })) as never);
    const res = await PUT(req("PUT", { price: 4500 }), params("p1"));
    expect(res.status).toBe(200);
    expect(prismaMock.plan.update.mock.calls[0][0].data).toMatchObject({ price: 4500, guestLimit: 120, name: "Casamento Essencial" });
  });

  it("won't delete a plan in use", async () => {
    for (const _count of [{ users: 2, invitations: 0 }, { users: 0, invitations: 1 }]) {
      prismaMock.plan.findUnique.mockResolvedValue({ ...stored, _count } as never);
      expect((await DELETE(req("DELETE"), params("p1"))).status).toBe(409);
    }
    expect(prismaMock.plan.delete).not.toHaveBeenCalled();
    prismaMock.plan.findUnique.mockResolvedValue({ ...stored, _count: { users: 0, invitations: 0 } } as never);
    expect((await DELETE(req("DELETE"), params("p1"))).status).toBe(200);
    expect(prismaMock.plan.delete).toHaveBeenCalledWith({ where: { id: "p1" } });
  });
});

describe("DELETE /api/admin/customers/[id]/plan", () => {
  it("takes the account's own plan away, leaving its invitations theirs", async () => {
    prismaMock.user.updateMany.mockResolvedValue({ count: 1 });
    expect((await REMOVE_ACCOUNT_PLAN(req("DELETE"), params("u1"))).status).toBe(200);
    expect(prismaMock.user.updateMany).toHaveBeenCalledWith({ where: { id: "u1" }, data: { planId: null, planGrantedAt: null } });
    expect(prismaMock.invitation.updateMany).not.toHaveBeenCalled();
    prismaMock.user.updateMany.mockResolvedValue({ count: 0 });
    expect((await REMOVE_ACCOUNT_PLAN(req("DELETE"), params("ghost"))).status).toBe(404);
  });
});
