import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { TEMPLATES } from "@/lib/templates";

export async function GET() {
  try {
    // Read template visibility overrides from the DB (persisted across deploys)
    const rows = await prisma.platformConfig.findMany({
      where: { key: { startsWith: "template:" } }
    });

    const metadata: Record<string, { isActive: boolean; isPremium: boolean }> = {};
    for (const row of rows) {
      const parts = row.key.split(":");
      if (parts.length !== 3) continue;
      const [, templateId, field] = parts;
      if (!metadata[templateId]) metadata[templateId] = { isActive: true, isPremium: false };
      if (field === "isActive") metadata[templateId].isActive = row.value === "true";
      if (field === "isPremium") metadata[templateId].isPremium = row.value === "true";
    }

    // Only return templates that have not been explicitly deactivated
    const activeTemplates = TEMPLATES.filter(t => {
      const meta = metadata[t.id];
      return meta ? meta.isActive !== false : true;
    });

    return NextResponse.json({ templates: activeTemplates, metadata });
  } catch (error) {
    console.error("Public templates fetch error:", error);
    // Fail open — return all templates rather than breaking the picker
    return NextResponse.json({ templates: TEMPLATES, metadata: {} });
  }
}
