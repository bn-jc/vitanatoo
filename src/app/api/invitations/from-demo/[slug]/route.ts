import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/apiAuth";
import { invitationCreationRefusal } from "@/lib/plan-limits";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";
import { randomCode } from "@/lib/random-code";
import { DEMO_INVITATIONS, canonicalDemoSlug } from "@/lib/demo-invitations";
import { logError } from "@/lib/logger";
import { ownerHandleFor } from "@/lib/owner-handle";

/**
 * Seeds a brand new, real invitation from one of the public demo templates
 * (DEMO_INVITATIONS — never real DB rows, see src/lib/invitations.ts) so a
 * visitor who likes a demo can start editing it instead of a blank slate.
 * Mirrors POST /api/invitations/[id]/clone: always starts as a DRAFT with a
 * fresh slug and a cleaned-up title. Demos have no guests/tables, so unlike
 * that route there's nothing to opt into copying.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { session, response } = await requireSession();
  if (response) return response;

  const { slug } = await params;
  const demo = DEMO_INVITATIONS[canonicalDemoSlug(slug)];
  if (!demo) return NextResponse.json({ error: "Modelo não encontrado" }, { status: 404 });

  const refused = await invitationCreationRefusal(session.user.id, demo.type);
  if (refused) return NextResponse.json(refused, { status: 403 });

  try {
    // Demo titles read like "Mpingo Real Demo: Yolanda & Dércio" — drop the
    // template/"Demo:" prefix so the owner's new invitation starts with a
    // plain couple-names title instead of carrying the demo branding.
    const newTitle = demo.title.replace(/^.*\bDemo:\s*/, "").trim() || demo.title;

    // Not the sample accounts: a guest would send the gift to that number.
    const dbData = toDbInvitation({ ...demo, registryAccounts: [] });
    dbData.title = newTitle;
    dbData.status = "DRAFT";
    dbData.slug = await generateUniqueEventSlug(newTitle);
    dbData.previewCode = randomCode();

    const invitation = await prisma.invitation.create({
      data: {
        ...dbData,
        ownerHandle: await ownerHandleFor(session.user.id),
        userId: session.user.id,
      } as unknown as Prisma.InvitationCreateInput,
    });

    return NextResponse.json(toClientInvitation(invitation));
  } catch (error) {
    logError("Clone demo invitation", error);
    return NextResponse.json({ error: "Erro ao criar convite a partir do modelo" }, { status: 500 });
  }
}
