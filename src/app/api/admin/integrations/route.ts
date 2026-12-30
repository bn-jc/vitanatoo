import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getIntegrationsStatus } from "@/lib/integrations";

/** Whether WhatsApp, storage and email work, with what each answered: "Integrações" in /admin/integracoes. */
export async function GET(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  return NextResponse.json(await getIntegrationsStatus());
}
