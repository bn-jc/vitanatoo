import { NextRequest, NextResponse, after } from "next/server";
import { isValidWebhookSignature } from "@/lib/whatsapp";
import { extractButtonTaps, handleRsvpButtonTap } from "@/lib/whatsapp-rsvp-buttons";
import { extractDeliveryFailures, recordDeliveryFailure } from "@/lib/whatsapp-delivery";
import { logError } from "@/lib/logger";

/**
 * Meta's WhatsApp Cloud API webhook (set as the callback URL in the Meta
 * app, subscribed to "messages"). Public, like any webhook: GET is Meta's
 * one-time check that the URL is ours (META_WHATSAPP_VERIFY_TOKEN), and
 * every POST must be signed with the app secret (META_WHATSAPP_APP_SECRET).
 * Two things are acted on: a guest tapping a confirm/decline button
 * (src/lib/whatsapp-rsvp-buttons.ts), and a message Meta couldn't deliver
 * (src/lib/whatsapp-delivery.ts). Meta gets its 200 straight away and the
 * rest happens after.
 */

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const verifyToken = process.env.META_WHATSAPP_VERIFY_TOKEN?.trim();
  if (verifyToken && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === verifyToken) {
    return new NextResponse(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function POST(req: NextRequest) {
  const appSecret = process.env.META_WHATSAPP_APP_SECRET?.trim();
  if (!appSecret) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const rawBody = await req.text();
  if (!isValidWebhookSignature(rawBody, req.headers.get("x-hub-signature-256"), appSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const taps = extractButtonTaps(body);
  const failures = extractDeliveryFailures(body);
  if (taps.length > 0 || failures.length > 0) {
    after(async () => {
      for (const failure of failures) await recordDeliveryFailure(failure);
      for (const tap of taps) {
        try {
          await handleRsvpButtonTap(tap);
        } catch (error) {
          logError("WhatsApp Webhook", error);
        }
      }
    });
  }
  return NextResponse.json({ received: true });
}
