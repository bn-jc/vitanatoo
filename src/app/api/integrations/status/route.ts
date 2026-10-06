import { NextResponse } from "next/server";
import { requireSession } from "@/lib/apiAuth";
import { getIntegrationsStatus } from "@/lib/integrations";

export async function GET() {
  const { response } = await requireSession();
  if (response) return response;

  const status = await getIntegrationsStatus();
  return NextResponse.json(status);
}
