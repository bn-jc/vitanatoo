import { NextRequest, NextResponse } from "next/server";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { requireCronSecret } from "@/lib/cron-auth";

/**
 * Uptime monitor probe for the WhatsApp channel — meant to be polled by an
 * external monitor (Uptime Kuma, etc.) every few minutes. Returns 200 only
 * while Meta accepts the configured number and token; 503 when it refuses
 * them (an expired token, say), is unreachable, or the META_WHATSAPP_* env
 * vars are missing, so the monitor alerts on any of those.
 *
 * Asks Meta for the live state on every hit, so it's protected by
 * the same CRON_SECRET bearer token as the /api/cron/* routes rather than
 * left open like GET /api/health.
 */
export async function GET(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const whatsapp = await checkWhatsAppStatus();
  return NextResponse.json(
    { whatsapp, timestamp: new Date().toISOString() },
    { status: whatsapp.state === "connected" ? 200 : 503 }
  );
}
