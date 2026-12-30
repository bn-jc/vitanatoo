import { isCoverFocus } from "@/lib/cover-focus";
import { CLOSING_SIGNATURE_MAX_LENGTH, CLOSING_TEXT_MAX_LENGTH, COUPLE_NOTE_MAX_LENGTH, CLOSING_PLACEMENTS, DATE_STYLES, DRESS_CODE_MAX_LENGTH, INVITE_IMAGE_STYLES, OPEN_THEMES, PROGRAM_NOTE_MAX_LENGTH, PROGRAM_STYLES, REGISTRY_STORE_MAX_LENGTH, VERSE_REF_MAX_LENGTH, VERSE_TEXT_MAX_LENGTH, isOptionalChoice, isOptionalText } from "@/lib/invite-options";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation, toDbInvitation, hideOwnerOnlyFields } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { deleteInvitationWithFiles } from "@/lib/delete-invitation";
import { hideUnrevealedRegistry } from "@/lib/registry-reveal";
import { slugifyName, RESERVED_SLUGS } from "@/lib/slug";
import { THANK_YOU_MAX_DAYS_AFTER, isValidThankYouDaysAfter } from "@/lib/thank-you-notifications";
import { isRsvpCardStyle, isRsvpCardTheme } from "@/lib/rsvp-card";
import { SHARE_TITLE_MAX_LENGTH, isNameOrder } from "@/lib/couple-names";
import { logError } from "@/lib/logger";
import { invitationType, validateInvitationTypeFields } from "@/lib/invitation-types";
import { plansApply, publishRefusal } from "@/lib/plan-limits";
import { isAdminAccount } from "@/lib/admin-auth";
import { getInstanceMode } from "@/lib/instance-mode";
import { LINK_LOCKED, linkLocked, lockedChange } from "@/lib/event-locks";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id }
    });

    if (!invitation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const session = await getSession();

    // Non-published invitations are only accessible to their owner
    if (invitation.status !== "PUBLISHED") {
      if (!session || invitation.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }

    const isOwner = !!session && invitation.userId === session.user.id;
    const clientInv = hideOwnerOnlyFields(hideUnrevealedRegistry(toClientInvitation(invitation), isOwner), isOwner);

    return NextResponse.json(clientInv);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const rawData = await req.json();
  const data = sanitizeObject(rawData);

  try {
    const { session, entity: existing, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id } }),
      (inv) => inv.userId
    );
    if (response) return response;

    // One plan is one event: the names are fixed once published, the date once
    // it has passed. We can still correct them, inside the customer's account.
    if (!session.admin) {
      const locked = lockedChange(getInstanceMode(), existing, data);
      if (locked) return NextResponse.json({ error: locked }, { status: 403 });
    }

    if (typeof data.slug === "string") {
      const candidate = slugifyName(data.slug, "convite");
      // Guests already have links with it: only we can change it then.
      if (existing.slug && candidate !== existing.slug && linkLocked(getInstanceMode(), existing) && !(await isAdminAccount())) {
        return NextResponse.json({ error: LINK_LOCKED }, { status: 403 });
      }
      if (RESERVED_SLUGS.has(candidate)) {
        return NextResponse.json({
          error: "Este URL não está disponível. Escolha outro."
        }, { status: 400 });
      }
      const collision = await prisma.invitation.findUnique({ where: { slug: candidate } });
      if (collision && collision.id !== id) {
        return NextResponse.json({
          error: "Este URL já está em uso por outro convite."
        }, { status: 400 });
      }
      data.slug = candidate;
    }

    if (data.thankYouDaysAfter !== undefined && !isValidThankYouDaysAfter(data.thankYouDaysAfter)) {
      return NextResponse.json({
        error: `O agradecimento deve ser enviado entre 0 e ${THANK_YOU_MAX_DAYS_AFTER} dias após o casamento.`
      }, { status: 400 });
    }
    if (data.rsvpCardStyle !== undefined && !isRsvpCardStyle(data.rsvpCardStyle)) {
      return NextResponse.json({ error: "Cartão de confirmação inválido." }, { status: 400 });
    }
    if (data.rsvpCardTheme !== undefined && !isRsvpCardTheme(data.rsvpCardTheme)) {
      return NextResponse.json({ error: "Tema do cartão inválido." }, { status: 400 });
    }
    if (data.dateStyle !== undefined && !isOptionalChoice(data.dateStyle, DATE_STYLES)) {
      return NextResponse.json({ error: "Estilo da data inválido." }, { status: 400 });
    }
    if (data.programStyle !== undefined && !isOptionalChoice(data.programStyle, PROGRAM_STYLES)) {
      return NextResponse.json({ error: "Estilo do programa inválido." }, { status: 400 });
    }
    if (data.openTheme !== undefined && !isOptionalChoice(data.openTheme, OPEN_THEMES)) {
      return NextResponse.json({ error: "Tema de abertura inválido." }, { status: 400 });
    }
    if (data.inviteImageStyle !== undefined && !isOptionalChoice(data.inviteImageStyle, INVITE_IMAGE_STYLES)) {
      return NextResponse.json({ error: "Estilo do convite em imagem inválido." }, { status: 400 });
    }
    if (data.closingPlacement !== undefined) {
      if (!isOptionalChoice(data.closingPlacement, CLOSING_PLACEMENTS)) {
        return NextResponse.json({ error: "Posição da foto final inválida." }, { status: 400 });
      }
      if (data.closingPlacement === "end") data.closingPlacement = null;
    }
    for (const [field, max, label] of [
      ["verseText", VERSE_TEXT_MAX_LENGTH, "O versículo"],
      ["verseRef", VERSE_REF_MAX_LENGTH, "A referência do versículo"],
      ["coupleNote", COUPLE_NOTE_MAX_LENGTH, "A nota dos noivos"],
      ["programNote", PROGRAM_NOTE_MAX_LENGTH, "A nota do programa"],
      ["dressCode", DRESS_CODE_MAX_LENGTH, "O dress code"],
      ["closingText", CLOSING_TEXT_MAX_LENGTH, "O texto da foto final"],
      ["closingSignature", CLOSING_SIGNATURE_MAX_LENGTH, "A assinatura da foto final"],
      ["registryStore", REGISTRY_STORE_MAX_LENGTH, "O nome da loja da lista de presentes"],
    ] as const) {
      if (data[field] === undefined) continue;
      if (!isOptionalText(data[field], max)) {
        return NextResponse.json({ error: `${label} pode ter até ${max} caracteres.` }, { status: 400 });
      }
      data[field] = data[field]?.trim() || null;
    }
    if (Array.isArray(data.galleryImages) && data.galleryImages.some((img: { focus?: unknown }) => img?.focus !== undefined && (img.focus === null || !isCoverFocus(img.focus)))) {
      return NextResponse.json({ error: "Ponto de foco de uma foto da galeria inválido." }, { status: 400 });
    }
    for (const [field, label] of [
      ["splashFocus", "da capa"],
      ["storyFocus", "da foto da história"],
      ["closingFocus", "da foto final"],
      ["brideFocus", "da foto da noiva"],
      ["groomFocus", "da foto do noivo"],
    ] as const) {
      if (data[field] !== undefined && !isCoverFocus(data[field])) {
        return NextResponse.json({ error: `Ponto de foco ${label} inválido.` }, { status: 400 });
      }
    }
    if (data.nameOrder !== undefined && data.nameOrder !== null && !isNameOrder(data.nameOrder)) {
      return NextResponse.json({ error: "Ordem dos nomes inválida." }, { status: 400 });
    }
    if (data.shareTitle !== undefined && data.shareTitle !== null) {
      if (typeof data.shareTitle !== "string" || data.shareTitle.trim().length > SHARE_TITLE_MAX_LENGTH) {
        return NextResponse.json({ error: `O título da partilha pode ter até ${SHARE_TITLE_MAX_LENGTH} caracteres.` }, { status: 400 });
      }
      data.shareTitle = data.shareTitle.trim() || null;
    }

    const typeError = validateInvitationTypeFields(data, invitationType(existing));
    if (typeError) return NextResponse.json({ error: typeError }, { status: 400 });

    const dbData = toDbInvitation(data);

    // Publishing has the plan's limits on the shared app (src/lib/plan-limits.ts);
    // one already published stays so, whatever is saved with it.
    const publishing = data.status === "PUBLISHED" && existing.status !== "PUBLISHED";
    if (publishing) {
      const eventDate = dbData.eventDate === undefined ? existing.eventDate : (dbData.eventDate as Date | null) || null;
      const refused = await publishRefusal({ ...existing, eventDate });
      if (refused) return NextResponse.json(refused, { status: 403 });
      if (!existing.publishedAt) dbData.publishedAt = new Date();
    } else if (existing.status === "PUBLISHED" && data.eventDate !== undefined && !data.eventDate && existing.eventDate && plansApply()) {
      return NextResponse.json({ error: "Um convite publicado precisa da data do evento." }, { status: 400 });
    }

    // The dashboard saves the whole invitation, eventDate included, so only
    // reject a past date when it's actually being changed — otherwise nothing
    // (e.g. the post-wedding thank-you settings) could be saved once the
    // wedding has happened.
    const eventDateChanged = dbData.eventDate
      && new Date(dbData.eventDate as string | number | Date).getTime() !== existing?.eventDate?.getTime();
    if (eventDateChanged) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDateObj = new Date(dbData.eventDate as string | number | Date);
      if (eventDateObj < today) {
        return NextResponse.json({
          error: "A data do evento não pode ser no passado."
        }, { status: 400 });
      }
      // A later date is a later deletion, warned about again (retention-server.ts).
      dbData.deletionWarnedAt = null;
    }
    
    const updated = await prisma.invitation.update({
      where: { id },
      data: dbData as Prisma.InvitationUpdateInput
    });

    return NextResponse.json(toClientInvitation(updated));
  } catch (error) {
    logError("Update invitation", error);
    return NextResponse.json({ error: "Error updating" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { entity: invitation, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id } }),
      (inv) => inv.userId
    );
    if (response) return response;

    await deleteInvitationWithFiles(invitation);
    return NextResponse.json({ success: true });
  } catch (error) {
    logError("Delete invitation", error);
    return NextResponse.json({ error: "Não foi possível apagar o convite." }, { status: 500 });
  }
}
