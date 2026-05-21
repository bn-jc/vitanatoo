import { NextResponse } from "next/server";
import { TEMPLATES } from "@/lib/templates";
import fs from "fs";
import path from "path";

const METADATA_PATH = path.join(process.cwd(), "src/lib/templates-metadata.json");

export async function GET() {
  try {
    let metadata: Record<string, { isActive: boolean; isPremium: boolean }> = {};
    if (fs.existsSync(METADATA_PATH)) {
      const data = fs.readFileSync(METADATA_PATH, "utf-8");
      metadata = JSON.parse(data);
    }

    // Return active templates and their premium tag status override
    const activeTemplates = TEMPLATES.filter(t => {
      const meta = metadata[t.id];
      return meta ? meta.isActive !== false : true;
    });

    return NextResponse.json({
      templates: activeTemplates,
      metadata: metadata
    });
  } catch (error) {
    console.error("Public templates fetch error:", error);
    return NextResponse.json({ templates: TEMPLATES, metadata: {} });
  }
}
