import { createHmac } from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeUser } from "@/test/fixtures";
import { makeParams, makeRequest, withSession } from "@/test/apiTestUtils";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
import { resetRateLimits } from "@/lib/rate-limit";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
import { DEFAULT_PLANS } from "@/lib/plans";
import { POST as checkout } from "./checkout/route";
import { GET as onePayment } from "./[id]/route";
import { POST as webhook } from "./zenofy/webhook/route";

const fetchMock = vi.fn();
const me = { user: { id: "u1", phone: "841234567", name: "Ana Silva" } };
const essencial = { ...DEFAULT_PLANS[1], id: "p1" };
const payment = (over = {}) => ({
  id: "pay1", userId: "u1", planId: "p1", planName: "Casamento Essencial", amount: 4000, status: "PENDING", checkoutId: "c1",
  checkoutUrl: "https://pay.zenofy.io/c/c1", expiresAt: new Date(Date.now() + 3600_000), method: null, paidAt: null, grantedAt: null, ...over,
});
const pay = (planId = "p1") => withSession(me, () => checkout(makeRequest("http://x/api/payments/checkout", { method: "POST", body: { planId } })));
const zenofyOrder = (status: string) => new Response(JSON.stringify({ success: true, status, currency: "MZN", totalAmount: 4000 }));
const send = (event: object, secret = "secret") => {
  const body = JSON.stringify(event);
  return webhook(new Request("http://x/api/payments/zenofy/webhook", {
    method: "POST", body, headers: { "x-signature": `sha256=${createHmac("sha256", secret).update(body).digest("hex")}` },
  }));
};
const paid = { event: "payment.succeeded", checkout_id: "c1", amount: 400000, currency: "MZN", payment_method: "mpesa" };

beforeEach(() => {
  resetPrismaMock();
  resetRateLimits();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("APP_URL", "https://vitana.rsvp");
  for (const [k, v] of [["API_KEY", "key"], ["PRODUCT_ID", "prod"], ["WEBHOOK_SECRET", "secret"]]) vi.stubEnv(`ZENOFY_${k}`, v);
  vi.stubGlobal("fetch", fetchMock.mockReset());
  prismaMock.$transaction.mockImplementation((async (fn: (tx: unknown) => unknown) => fn(prismaMock)) as never);
  prismaMock.user.findUnique.mockResolvedValue(makeUser({ id: "u1", name: "Ana Silva", email: "ana@x.mz" }));
  prismaMock.plan.findUnique.mockResolvedValue(essencial as never);
  prismaMock.invitation.findMany.mockResolvedValue([]);
  prismaMock.planPayment.findMany.mockResolvedValue([]);
  prismaMock.planPayment.create.mockResolvedValue(payment() as never);
  prismaMock.planPayment.delete.mockResolvedValue(payment() as never);
  prismaMock.planPayment.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.user.updateMany.mockResolvedValue({ count: 1 });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("POST /api/payments/checkout", () => {
  it("creates the payment at the plan's own price and answers its page", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ checkout_id: "c1", checkout_url: "https://pay.zenofy.io/c/c1" })));
    const res = await pay();
    expect(await res.json()).toEqual({ url: "https://pay.zenofy.io/c/c1" });
    expect(prismaMock.planPayment.create.mock.calls[0][0].data).toMatchObject({ userId: "u1", planId: "p1", amount: 4000 });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      amount: 400000, reference: "pay1", customer: { phone: "+258841234567" }, success_url: "https://vitana.rsvp/dashboard/plano?pagamento=pay1",
    });
  });

  it("needs a login, and doesn't exist with online payment off", async () => {
    const req = () => makeRequest("http://x", { method: "POST", body: { planId: "p1" } });
    expect((await withSession(null, () => checkout(req()))).status).toBe(401);
    vi.stubEnv("ZENOFY_API_KEY", "");
    expect((await pay()).status).toBe(404);
  });

  it.each([
    ["a price range", { plan: { ...DEFAULT_PLANS[0], id: "p1" } }, 409],
    ["a price from", { plan: { ...DEFAULT_PLANS[3], id: "p1" } }, 409],
    ["a hidden plan", { plan: { ...essencial, isPublic: false } }, 409],
    ["an account that has a plan", { user: { planId: "p2" } }, 409],
    ["a single name", { user: { name: "Ana" } }, 400],
    ["no email", { user: { email: null } }, 400],
  ])("refuses %s before asking Zenofy", async (_what, { plan, user }: { plan?: object; user?: object }, status) => {
    if (plan) prismaMock.plan.findUnique.mockResolvedValue(plan as never);
    if (user) prismaMock.user.findUnique.mockResolvedValue(makeUser({ name: "Ana Silva", email: "a@x.mz", ...user }));
    expect((await pay()).status).toBe(status);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a plan too small for the guest list", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "i1", type: "wedding" }] as never);
    prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count: 150 } } as never);
    const res = await pay();
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("150");
  });

  it.each([{ status: "REVIEW", grantedAt: null }, { status: "PAID", grantedAt: null }])("takes no second payment while one waits for us ($status)", async (held) => {
    prismaMock.planPayment.findMany.mockResolvedValueOnce([held] as never);
    expect((await pay()).status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("goes back to a page still open instead of making a second one", async () => {
    prismaMock.planPayment.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([payment()] as never);
    fetchMock.mockResolvedValue(zenofyOrder("PENDING"));
    expect(await (await pay()).json()).toEqual({ url: "https://pay.zenofy.io/c/c1" });
    expect(prismaMock.planPayment.create).not.toHaveBeenCalled();
  });

  it("never charges again when the payment they'd started is paid", async () => {
    prismaMock.planPayment.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([payment()] as never);
    prismaMock.planPayment.findUnique.mockResolvedValue(payment({ status: "PAID" }) as never);
    fetchMock.mockResolvedValue(zenofyOrder("PAID"));
    expect(await (await pay()).json()).toEqual({ paidId: "pay1" });
    expect(prismaMock.planPayment.create).not.toHaveBeenCalled();
  });

  it("says so and keeps nothing when Zenofy can't be reached", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    expect((await pay()).status).toBe(502);
    expect(prismaMock.planPayment.delete).toHaveBeenCalledWith({ where: { id: "pay1" } });
  });
});

describe("POST /api/payments/zenofy/webhook", () => {
  beforeEach(() => { prismaMock.planPayment.findUnique.mockResolvedValue(payment() as never); });

  it("gives the plan on a signed payment of the right amount, only to an account without one", async () => {
    expect((await send(paid)).status).toBe(200);
    expect(prismaMock.planPayment.updateMany.mock.calls[0][0]).toMatchObject({ where: { id: "pay1", status: "PENDING" }, data: { status: "PAID", method: "mpesa" } });
    expect(prismaMock.user.updateMany.mock.calls[0][0]).toMatchObject({ where: { id: "u1", planId: null }, data: { planId: "p1" } });
    expect(prismaMock.planPayment.update.mock.calls[0][0].data).toEqual({ grantedAt: expect.any(Date) });
  });

  it("does nothing with a wrong signature", async () => {
    expect((await send(paid, "guess")).status).toBe(401);
    expect(prismaMock.planPayment.updateMany).not.toHaveBeenCalled();
  });

  it("does nothing the second time", async () => {
    prismaMock.planPayment.updateMany.mockResolvedValue({ count: 0 });
    expect((await send(paid)).status).toBe(200);
    expect(prismaMock.user.updateMany).not.toHaveBeenCalled();
  });

  it("holds a payment of another amount for us to look at", async () => {
    await send({ ...paid, amount: 4000 });
    expect(prismaMock.planPayment.updateMany.mock.calls[0][0].data).toMatchObject({ status: "REVIEW" });
    expect(prismaMock.user.updateMany).not.toHaveBeenCalled();
  });

  it("takes back, on a refund, only the plan this payment gave", async () => {
    const grantedAt = new Date("2027-01-01");
    prismaMock.planPayment.findUniqueOrThrow.mockResolvedValue(payment({ grantedAt }) as never);
    await send({ event: "payment.refunded", checkout_id: "c1" });
    expect(prismaMock.user.updateMany.mock.calls[0][0]).toEqual({
      where: { id: "u1", planId: "p1", planGrantedAt: grantedAt }, data: { planId: null, planGrantedAt: null },
    });
  });

  it("asks Zenofy to try again when the database fails", async () => {
    prismaMock.planPayment.findUnique.mockRejectedValue(new Error("db"));
    expect((await send(paid)).status).toBe(500);
  });
});

describe("GET /api/payments/[id]", () => {
  const get = () => withSession(me, () => onePayment(makeRequest("http://x"), makeParams({ id: "pay1" })));

  it("confirms with Zenofy without waiting for the webhook", async () => {
    prismaMock.planPayment.findUnique.mockResolvedValueOnce(payment() as never).mockResolvedValueOnce(payment({ status: "PAID", grantedAt: new Date() }) as never);
    fetchMock.mockResolvedValue(zenofyOrder("PAID"));
    expect((await (await get()).json()).payment).toMatchObject({ status: "PAID" });
    expect(prismaMock.user.updateMany).toHaveBeenCalled();
  });

  it("refuses someone else's payment", async () => {
    prismaMock.planPayment.findUnique.mockResolvedValue(payment({ userId: "u2" }) as never);
    expect((await get()).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
