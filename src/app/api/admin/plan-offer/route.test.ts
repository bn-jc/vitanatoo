import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { DELETE, PUT } from "./route";
import { GET as LIST } from "../plans/route";
import { getPublicPlans } from "@/lib/public-plans";
import { EVENT_PLANS } from "@/lib/plans";

const offer = { name: "Dia dos Namorados", from: "2027-02-10", until: "2027-02-14", prices: { Essencial: 750 } };
const rows = EVENT_PLANS.map((p) => ({ id: p.name, ...p, _count: { users: 0, invitations: 0 } }));
const req = (method: string, body?: unknown, secret = "s3cret") => new Request("http://localhost/api/admin/plan-offer", {
  method, headers: { authorization: `Bearer ${secret}` }, body: body === undefined ? undefined : JSON.stringify(body),
});

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-02-12T10:00:00Z") });
  prismaMock.plan.findMany.mockResolvedValue(rows as never);
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

describe("/api/admin/plan-offer", () => {
  it("is ours only", async () => {
    expect((await PUT(req("PUT", offer, "wrong"))).status).toBe(401);
    expect((await DELETE(req("DELETE", undefined, "wrong"))).status).toBe(401);
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
    expect(prismaMock.platformConfig.deleteMany).not.toHaveBeenCalled();
  });

  it("saves a checked offer, never touching the plans, and removes it", async () => {
    expect((await PUT(req("PUT", { ...offer, prices: { Essencial: 1000 } }))).status).toBe(400);
    expect((await PUT(req("PUT", { ...offer, until: "2027-02-11" }))).status).toBe(400);
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
    expect((await PUT(req("PUT", offer))).status).toBe(200);
    expect(JSON.parse(prismaMock.platformConfig.upsert.mock.calls[0][0].create.value as string)).toEqual(offer);
    expect(prismaMock.plan.update).not.toHaveBeenCalled();
    expect((await DELETE(req("DELETE"))).status).toBe(200);
    expect(prismaMock.platformConfig.deleteMany).toHaveBeenCalledWith({ where: { key: "plans.offer" } });
  });

  it("gives visitors today's price, and /admin the plan's own with the offer's beside it", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "plans.offer", value: JSON.stringify(offer) } as never);
    expect((await getPublicPlans()).map((p) => p.price)).toEqual([500, 750, 2000]);
    const { plans } = await (await LIST(req("GET"))).json();
    expect(plans.map((p: { price: number; offerPrice: number | null }) => [p.price, p.offerPrice])).toEqual([[500, null], [1000, 750], [2000, null]]);
    vi.setSystemTime(new Date("2027-02-15T10:00:00Z"));
    expect((await getPublicPlans()).map((p) => p.price)).toEqual([500, 1000, 2000]);
  });

  it("still shows the prices when the offer can't be read", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "plans.offer", value: "{" } as never);
    expect(await getPublicPlans()).toHaveLength(3);
    prismaMock.platformConfig.findUnique.mockRejectedValue(new Error("down"));
    expect((await getPublicPlans()).map((p) => p.price)).toEqual([500, 1000, 2000]);
  });
});
