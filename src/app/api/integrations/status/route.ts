import { NextResponse } from "next/server";
import { requireSession } from "@/lib/apiAuth";
import { getIntegrationsStatus, checkWhatsAppStatus } from "@/lib/integrations";

export async function GET(request: Request) {
  const { response } = await requireSession();
  if (response) return response;

  // ?only=whatsapp: just the WhatsApp check (the Messages tab), without also
  // probing storage and the mail server.
  if (new URL(request.url).searchParams.get("only") === "whatsapp") {
    return NextResponse.json({ whatsapp: await checkWhatsAppStatus() });
  }

  const status = await getIntegrationsStatus();
  return NextResponse.json(status);
}
