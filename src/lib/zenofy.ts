import { createHmac, timingSafeEqual } from "crypto";
import { isPlatformInstance } from "@/lib/instance-mode";

/**
 * Zenofy, who takes the payments for our plans (M-Pesa, e-Mola, cards) on
 * the shared app: everything that knows its API is here, and what a payment
 * means for an account is in src/lib/plan-payments.ts. We use one product of
 * type "API payment gateway": the price goes in each request, the customer
 * pays on Zenofy's page, and Zenofy tells our webhook.
 * https://zenofy.io/doc/api-order-api-gateway
 */
const DEFAULT_API_URL = "https://api.zenofy.io";
const TIMEOUT_MS = 15_000;
const CURRENCY = "MZN";

interface ZenofyConfig {
  apiUrl: string;
  apiKey: string;
  productId: string;
  webhookSecret: string;
}

function zenofyConfig(): ZenofyConfig | null {
  const env = (name: string) => process.env[name]?.trim() ?? "";
  const apiKey = env("ZENOFY_API_KEY");
  const productId = env("ZENOFY_PRODUCT_ID");
  const webhookSecret = env("ZENOFY_WEBHOOK_SECRET");
  if (!apiKey || !productId || !webhookSecret) return null;
  return { apiUrl: (env("ZENOFY_API_URL") || DEFAULT_API_URL).replace(/\/+$/, ""), apiKey, productId, webhookSecret };
}

/** Whether customers can pay for a plan online: the shared app, with Zenofy fully set up. */
export function onlinePaymentsOn(): boolean {
  return isPlatformInstance() && zenofyConfig() !== null;
}

async function call(path: string, init?: { method: string; body: unknown }): Promise<Record<string, unknown>> {
  const config = zenofyConfig();
  if (!config) throw new Error("Zenofy is not configured");
  const res = await fetch(`${config.apiUrl}${path}`, {
    method: init?.method ?? "GET",
    headers: { "Api-Key": config.apiKey, ...(init ? { "Content-Type": "application/json" } : {}) },
    body: init ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  // Zenofy may refuse with a 200 and `success: false`.
  if (!res.ok || !data || data.success === false) {
    throw new Error(`Zenofy ${path.split("?")[0]}: ${res.status} ${typeof data?.message === "string" ? data.message : "no message"}`);
  }
  return data;
}

export interface ZenofyCheckout {
  id: string;
  url: string;
  expiresAt: Date | null;
}

/** Creates a payment page for `amount` whole meticais. Throws when Zenofy refuses or can't be reached. */
export async function createZenofyCheckout(order: {
  reference: string;
  amount: number;
  description: string;
  customer: { name: string; email: string; phone: string };
  successUrl: string;
  cancelUrl: string;
}): Promise<ZenofyCheckout> {
  const data = await call("/checkout/order-api-gateway", {
    method: "POST",
    body: {
      productId: zenofyConfig()?.productId,
      amount: order.amount * 100, // minor units
      currency: CURRENCY,
      reference: order.reference,
      description: order.description,
      customer: order.customer,
      success_url: order.successUrl,
      cancel_url: order.cancelUrl,
      language: "pt",
    },
  });
  const { checkout_id: id, checkout_url: url, expires_at: expires } = data;
  if (typeof id !== "string" || !id || typeof url !== "string" || !url.startsWith("https://")) {
    throw new Error("Zenofy answered without a payment page");
  }
  const expiresAt = typeof expires === "string" ? new Date(expires) : null;
  return { id, url, expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null };
}

/** What Zenofy says happened to an order. `exact` is whether it's the amount and currency we asked for. */
export type ZenofyOutcome =
  | { status: "PAID"; exact: boolean; method: string | null }
  | { status: "REFUNDED" | "CHARGEBACK" | "PENDING" };

const isExact = (currency: unknown, minorUnits: unknown, amount: number) =>
  typeof currency === "string" && currency.toUpperCase() === CURRENCY && typeof minorUnits === "number" && Math.round(minorUnits) === amount * 100;

/** Asks Zenofy about an order of `amount` whole meticais. */
export async function getZenofyOrder(checkoutId: string, amount: number): Promise<ZenofyOutcome> {
  const data = await call(`/checkout/order-status?orderId=${encodeURIComponent(checkoutId)}`);
  // Unlike the rest of the API, totalAmount is in meticais, with decimals.
  const total = typeof data.totalAmount === "number" ? data.totalAmount * 100 : null;
  switch (String(data.status).toUpperCase()) {
    case "PAID": return { status: "PAID", exact: isExact(data.currency, total, amount), method: null };
    case "REFUNDED": return { status: "REFUNDED" };
    default: return { status: "PENDING" }; // or cancelled, or expired: not paid
  }
}

/** Whether a webhook's raw body carries our secret's signature (`X-Signature: sha256=<hex>`). */
export function isZenofySignature(rawBody: string, header: string | null): boolean {
  const secret = zenofyConfig()?.webhookSecret;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  const given = Buffer.from(header.slice("sha256=".length), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** A webhook's order and what happened to it, or null when it isn't about a payment. */
export function readZenofyEvent(body: unknown): { checkoutId: string; outcome: (amount: number) => ZenofyOutcome } | null {
  if (!body || typeof body !== "object") return null;
  const event = body as Record<string, unknown>;
  const checkoutId = event.checkout_id;
  if (typeof checkoutId !== "string" || !checkoutId) return null;
  switch (event.event) {
    case "payment.succeeded": return {
      checkoutId,
      outcome: (amount) => ({
        status: "PAID",
        exact: isExact(event.currency, event.amount, amount),
        method: typeof event.payment_method === "string" ? event.payment_method.slice(0, 40) : null,
      }),
    };
    case "payment.refunded": return { checkoutId, outcome: () => ({ status: "REFUNDED" }) };
    case "payment.chargeback": return { checkoutId, outcome: () => ({ status: "CHARGEBACK" }) };
    default: return null;
  }
}
