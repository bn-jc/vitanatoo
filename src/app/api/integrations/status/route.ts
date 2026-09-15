import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getIntegrationsStatus } from "@/lib/integrations";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = await getIntegrationsStatus();
  return NextResponse.json(status);
}
