import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { TEMPLATES } from "@/lib/templates";
import fs from "fs";
import path from "path";

const METADATA_PATH = path.join(process.cwd(), "src/lib/templates-metadata.json");

function getTemplatesMetadata(): Record<string, { isActive: boolean; isPremium: boolean }> {
  try {
    if (fs.existsSync(METADATA_PATH)) {
      const data = fs.readFileSync(METADATA_PATH, "utf-8");
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Failed to read templates metadata:", e);
  }
  return {};
}

function saveTemplatesMetadata(metadata: Record<string, { isActive: boolean; isPremium: boolean }>) {
  try {
    const dir = path.dirname(METADATA_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(METADATA_PATH, JSON.stringify(metadata, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to save templates metadata:", e);
  }
}

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // 1. Group invitations by templateId to calculate popularity
    const popularityGroup = await prisma.invitation.groupBy({
      by: ["templateId"],
      _count: {
        id: true
      }
    });

    const popularityLookup: Record<string, number> = {};
    for (const p of popularityGroup) {
      popularityLookup[p.templateId] = p._count.id;
    }

    // 2. Read template overrides metadata
    const metadata = getTemplatesMetadata();

    // 3. Ensure all templates have default metadata settings
    const mergedMetadata: Record<string, { isActive: boolean; isPremium: boolean }> = {};
    for (const t of TEMPLATES) {
      mergedMetadata[t.id] = {
        isActive: metadata[t.id] ? metadata[t.id].isActive : true,
        isPremium: metadata[t.id] ? metadata[t.id].isPremium : false
      };
    }

    return NextResponse.json({
      success: true,
      templates: TEMPLATES,
      metadata: mergedMetadata,
      popularity: popularityLookup
    });
  } catch (error) {
    console.error("Failed to load templates stats:", error);
    return NextResponse.json({ error: "Failed to load templates stats" }, { status: 500 });
  }
}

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

    const metadata = getTemplatesMetadata();
    metadata[templateId] = {
      isActive: isActive !== undefined ? isActive : (metadata[templateId] ? metadata[templateId].isActive : true),
      isPremium: isPremium !== undefined ? isPremium : (metadata[templateId] ? metadata[templateId].isPremium : false)
    };

    saveTemplatesMetadata(metadata);

    return NextResponse.json({
      success: true,
      templateId,
      settings: metadata[templateId]
    });
  } catch (error) {
    console.error("Failed to update template configuration:", error);
    return NextResponse.json({ error: "Failed to update template configuration" }, { status: 500 });
  }
}
