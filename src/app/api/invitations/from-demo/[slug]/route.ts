import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";
import { DEMO_INVITATIONS } from "@/lib/invitations";

/**
 * Seeds a brand new, real invitation from one of the public demo templates
 * (DEMO_INVITATIONS — never real DB rows, see src/lib/invitations.ts) so a
 * visitor who likes a demo can start editing it instead of a blank slate.
 * Mirrors POST /api/invitations/[id]/clone: always starts as a DRAFT with a
 * fresh slug, a cleaned-up title, and an unclaimed registry. Demos have no
 * guests/tables, so unlike that route there's nothing to opt into copying.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug } = await params;
  const demo = DEMO_INVITATIONS[slug];
  if (!demo) return NextResponse.json({ error: "Modelo não encontrado" }, { status: 404 });

  try {
    // Demo titles read like "Onyx Royale Demo: Elena & Daniel" — drop the
    // template/"Demo:" prefix so the owner's new invitation starts with a
    // plain couple-names title instead of carrying the demo branding.
    const newTitle = demo.title.replace(/^.*\bDemo:\s*/, "").trim() || demo.title;

    const dbData = toDbInvitation({
      ...demo,
      registryItems: (demo.registryItems || []).map((item) => ({
        ...item,
        claimed: false,
        claimedBy: undefined,
      })),
    });
    dbData.title = newTitle;
    dbData.status = "DRAFT";
    dbData.slug = await generateUniqueEventSlug(newTitle);

    const invitation = await prisma.invitation.create({
      data: {
        ...dbData,
        userId: session.user.id,
      } as unknown as Prisma.InvitationCreateInput,
    });

    return NextResponse.json(toClientInvitation(invitation));
  } catch (error) {
    console.error("Clone demo invitation error:", error);
    return NextResponse.json({ error: "Erro ao criar convite a partir do modelo" }, { status: 500 });
  }
}
