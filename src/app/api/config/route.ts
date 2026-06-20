import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { DEFAULT_CONFIG } from "@/lib/config-defaults";

export async function GET() {
  try {
    const configs = await prisma.platformConfig.findMany({
      where: { key: { in: ["support_email", "support_msisdn"] } }
    });
    const configMap = configs.reduce((acc: any, c: any) => ({ ...acc, [c.key]: c.value }), {} as Record<string, string>);
    
    return NextResponse.json({
      support_email: configMap.support_email ?? DEFAULT_CONFIG.support_email,
      support_msisdn: configMap.support_msisdn ?? DEFAULT_CONFIG.support_msisdn
    });
  } catch (error) {
    return NextResponse.json({
      support_email: DEFAULT_CONFIG.support_email,
      support_msisdn: DEFAULT_CONFIG.support_msisdn
    });
  }
}
