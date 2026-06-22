import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { TEMPLATES } from "@/lib/templates";

// ── Helpers ──────────────────────────────────────────────────────────────────

async function getTemplatesMetadata(): Promise<Record<string, { isActive: boolean; isPremium: boolean }>> {
  const rows = await prisma.platformConfig.findMany({
    where: { key: { startsWith: "template:" } }
  });

  const metadata: Record<string, { isActive: boolean; isPremium: boolean }> = {};

  for (const row of rows) {
    // Key format: "template:<id>:isActive" or "template:<id>:isPremium"
    const parts = row.key.split(":");
    if (parts.length !== 3) continue;
    const [, templateId, field] = parts;
    if (!metadata[templateId]) metadata[templateId] = { isActive: true, isPremium: false };
    if (field === "isActive") metadata[templateId].isActive = row.value === "true";
    if (field === "isPremium") metadata[templateId].isPremium = row.value === "true";
  }

  return metadata;
}

async function setTemplateField(templateId: string, field: "isActive" | "isPremium", value: boolean) {
  const key = `template:${templateId}:${field}`;
  await prisma.platformConfig.upsert({
    where: { key },
    update: { value: String(value) },
    create: { key, value: String(value) },
  });
}

// ── GET /api/admin/templates ──────────────────────────────────────────────────

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Group invitations by templateId to calculate usage popularity
    const popularityGroup = await prisma.invitation.groupBy({
      by: ["templateId"],
      _count: { id: true }
    });

    const popularityLookup: Record<string, number> = {};
    for (const p of popularityGroup) {
      popularityLookup[p.templateId] = p._count.id;
    }

    // Read metadata from DB (persisted across deploys)
    const metadata = await getTemplatesMetadata();

    // Ensure all templates have default metadata settings in the response
    const mergedMetadata: Record<string, { isActive: boolean; isPremium: boolean }> = {};
    for (const t of TEMPLATES) {
      mergedMetadata[t.id] = {
        isActive: metadata[t.id] ? metadata[t.id].isActive : true,
        isPremium: metadata[t.id] ? metadata[t.id].isPremium : false,
      };
    }

    return NextResponse.json({
      success: true,
      templates: TEMPLATES,
      metadata: mergedMetadata,
      popularity: popularityLookup,
    });
  } catch (error) {
    console.error("Failed to load templates stats:", error);
    return NextResponse.json({ error: "Failed to load templates stats" }, { status: 500 });
  }
}

// ── POST /api/admin/templates ─────────────────────────────────────────────────

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { templateId, isActive, isPremium } = await req.json();

    if (!templateId) {
      return NextResponse.json({ error: "Template ID is required" }, { status: 400 });
    }

    // Validate that the template actually exists
    const templateExists = TEMPLATES.some(t => t.id === templateId);
    if (!templateExists) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    // Persist each changed field individually so we only write what changed
    if (isActive !== undefined) {
      await setTemplateField(templateId, "isActive", Boolean(isActive));
    }
    if (isPremium !== undefined) {
      await setTemplateField(templateId, "isPremium", Boolean(isPremium));
    }

    // Return the final state from DB
    const updated = await getTemplatesMetadata();
    const settings = updated[templateId] ?? { isActive: true, isPremium: false };

    return NextResponse.json({ success: true, templateId, settings });
  } catch (error) {
    console.error("Failed to update template configuration:", error);
    return NextResponse.json({ error: "Failed to update template configuration" }, { status: 500 });
  }
}
