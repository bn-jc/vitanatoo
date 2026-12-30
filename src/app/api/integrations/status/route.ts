import { NextResponse } from "next/server";
import { requireSession } from "@/lib/apiAuth";
import { checkWhatsAppStatus } from "@/lib/integrations";

/**
 * Whether messages can go by WhatsApp, for the Messages tab: only its state.
 * What went wrong, and the other services, are ours (GET /api/admin/integrations).
 */
export async function GET() {
  const { response } = await requireSession();
  if (response) return response;
  const { state } = await checkWhatsAppStatus();
  return NextResponse.json({ whatsapp: { state } });
}
