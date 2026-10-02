import { NextRequest, NextResponse } from "next/server";
import { checkWhatsAppStatus } from "@/lib/integrations";

/**
 * Uptime monitor probe for the Evolution API WhatsApp channel — meant to be
 * polled by an external monitor (Uptime Kuma, etc.) every few minutes.
 * Returns 200 only while the Evolution instance reports state "open"
 * (paired and connected); 503 when it's disconnected, unreachable, or the
 * EVOLUTION_* env vars are missing, so the monitor alerts on any of those.
 *
 * Asks Evolution API for the live state on every hit, so it's protected by
 * the same CRON_SECRET bearer token as the /api/cron/* routes rather than
 * left open like GET /api/health.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET não está configurado." }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const whatsapp = await checkWhatsAppStatus();
  return NextResponse.json(
    { whatsapp, timestamp: new Date().toISOString() },
    { status: whatsapp.state === "connected" ? 200 : 503 }
  );
}
