import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { getIntegrationsStatus } from "@/lib/integrations";

export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const status = await getIntegrationsStatus();
  return NextResponse.json(status);
}
