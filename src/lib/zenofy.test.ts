import { createHmac } from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createZenofyCheckout, getZenofyOrder, isZenofySignature, onlinePaymentsOn, readZenofyEvent } from "./zenofy";

const fetchMock = vi.fn();
const answer = (body: unknown, status = 200) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
const order = {
  reference: "pay1", amount: 4000, description: "Plano", customer: { name: "Ana Silva", email: "a@x.mz", phone: "+258841234567" },
  successUrl: "https://v.test/ok", cancelUrl: "https://v.test/no",
};

beforeEach(() => {
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ZENOFY_API_KEY", "key");
  vi.stubEnv("ZENOFY_PRODUCT_ID", "prod");
  vi.stubEnv("ZENOFY_WEBHOOK_SECRET", "secret");
  vi.stubEnv("ZENOFY_API_URL", "");
  vi.stubGlobal("fetch", fetchMock.mockReset());
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("onlinePaymentsOn", () => {
  it("needs the shared app and every setting", () => {
    expect(onlinePaymentsOn()).toBe(true);
    vi.stubEnv("ZENOFY_WEBHOOK_SECRET", " ");
    expect(onlinePaymentsOn()).toBe(false);
    vi.stubEnv("ZENOFY_WEBHOOK_SECRET", "secret");
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(onlinePaymentsOn()).toBe(false);
  });
});

describe("createZenofyCheckout", () => {
  it("asks for the price in minor units and returns the payment page", async () => {
    answer({ checkout_id: "c1", checkout_url: "https://pay.zenofy.io/c/c1", expires_at: "2027-01-01T00:00:00.0000000Z" });
    expect(await createZenofyCheckout(order)).toEqual({ id: "c1", url: "https://pay.zenofy.io/c/c1", expiresAt: new Date("2027-01-01T00:00:00Z") });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.zenofy.io/checkout/order-api-gateway");
    expect(init.headers["Api-Key"]).toBe("key");
    expect(JSON.parse(init.body)).toMatchObject({ productId: "prod", amount: 400000, currency: "MZN", reference: "pay1", success_url: "https://v.test/ok" });
  });

  it("throws on a refusal, even one sent as a 200, and on a page that isn't https", async () => {
    answer({ success: false, message: "Nope" });
    await expect(createZenofyCheckout(order)).rejects.toThrow("Nope");
    answer({ checkout_id: "c1", checkout_url: "javascript:alert(1)" });
    await expect(createZenofyCheckout(order)).rejects.toThrow("payment page");
    fetchMock.mockResolvedValueOnce(new Response("<h2>Not Found</h2>", { status: 404 }));
    await expect(createZenofyCheckout(order)).rejects.toThrow("404");
  });
});

describe("getZenofyOrder", () => {
  it("reads the total in meticais and checks it against ours", async () => {
    answer({ success: true, status: "PAID", currency: "MZN", totalAmount: 4000 });
    expect(await getZenofyOrder("c1", 4000)).toEqual({ status: "PAID", exact: true, method: null });
    answer({ success: true, status: "PAID", currency: "MZN", totalAmount: 40 });
    expect(await getZenofyOrder("c1", 4000)).toMatchObject({ exact: false });
    answer({ success: true, status: "PAID", currency: "USD", totalAmount: 4000 });
    expect(await getZenofyOrder("c1", 4000)).toMatchObject({ exact: false });
  });

  it("counts anything not paid or refunded as pending", async () => {
    for (const status of ["PENDING", "CANCELLED", "EXPIRED", undefined]) {
      answer({ success: true, status });
      expect(await getZenofyOrder("c1", 4000)).toEqual({ status: "PENDING" });
    }
  });
});

describe("webhooks", () => {
  it("accepts only our secret's signature of the exact body", () => {
    const sign = (body: string, secret: string) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
    expect(isZenofySignature("{}", sign("{}", "secret"))).toBe(true);
    expect(isZenofySignature("{ }", sign("{}", "secret"))).toBe(false);
    expect(isZenofySignature("{}", sign("{}", "other"))).toBe(false);
    expect(isZenofySignature("{}", null)).toBe(false);
    expect(isZenofySignature("{}", "sha256=")).toBe(false);
  });

  it("reads a payment's amount in minor units, and ignores other events", () => {
    const event = readZenofyEvent({ event: "payment.succeeded", checkout_id: "c1", amount: 400000, currency: "MZN", payment_method: "mpesa" });
    expect(event?.checkoutId).toBe("c1");
    expect(event?.outcome(4000)).toEqual({ status: "PAID", exact: true, method: "mpesa" });
    expect(event?.outcome(7500)).toMatchObject({ exact: false });
    expect(readZenofyEvent({ event: "payment.refunded", checkout_id: "c1" })?.outcome(1)).toEqual({ status: "REFUNDED" });
    expect(readZenofyEvent({ event: "order.created", checkout_id: "c1" })).toBeNull();
    expect(readZenofyEvent({ event: "payment.succeeded" })).toBeNull();
    expect(readZenofyEvent(null)).toBeNull();
  });
});
