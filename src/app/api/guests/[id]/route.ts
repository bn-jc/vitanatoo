import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateMozambicanPhone } from "@/lib/phone";
import { sendWhatsApp, sendWhatsAppImage, type WhatsAppResult } from "@/lib/whatsapp";
import { buildRsvpCardData, resolveRsvpCardStyle } from "@/lib/rsvp-card";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { buildRsvpStatusMessage } from "@/lib/rsvp-notifications";
import { buildProgramText } from "@/lib/date-utils";
import { toClientInvitation, toPublicGuest } from "@/lib/db-utils";
import { logError } from "@/lib/logger";
import { forwardFailedToCouple } from "@/lib/whatsapp-couple-fallback";
import { slugifyName } from "@/lib/slug";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";
import { isRsvpDeadlinePassed } from "@/lib/rsvp-deadline";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { serializeCompanionNames } from "@/lib/companion-names";
import { normalizeAttendingCount, peopleComing } from "@/lib/guests/attending";

/** Public RSVP updates allowed per IP per minute — far more than a guest
 * clicking through the form needs. */
const PUBLIC_RSVP_UPDATES_PER_MINUTE = 20;
/** Automatic WhatsApp replies per guest per hour. The PUT is open to anyone
 * with the guest's link, so without a cap a script flipping CONFIRMED ⇄
 * DECLINED would flood the guest from the couple's number (and draw a card
 * each time). A guest who genuinely changes their mind still hears back. */
const RSVP_NOTIFICATIONS_PER_GUEST_PER_HOUR = 3;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();

  try {
    const guest = await prisma.guest.findUnique({
      where: { id },
      include: { invitation: true }
    });

    if (!guest) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    // Authenticated owner: return full guest record
    if (session && guest.invitation.userId === session.user.id) {
      return NextResponse.json(guest);
    }

    // Public (unauthenticated) access: return restricted subset needed by the invite viewer
    // This allows guests to load their own RSVP status without exposing the full list.
    // Includes tableId (seating reveal) and message (personalized welcome text) —
    // both are shown back to this same guest by the invite viewer.
    return NextResponse.json(toPublicGuest(guest));
  } catch {
    return NextResponse.json({ error: "Error loading guest" }, { status: 500 });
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
    const guest = await prisma.guest.findUnique({
      where: { id },
      include: { invitation: true }
    });

    if (!guest) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    const session = await getSession();
    if (!session) {
      // Public guest RSVP flow: the guest's answer, and nothing else. Not
      // `count`: how many people the invite is for is the couple's to set (it
      // goes on the confirmation card and into their headcount), and the
      // invite never sends it. But how many of them are coming, when fewer
      // and the couple asks (Invitation.askAttendingCount), and the names of
      // the others in their party (Invitation.askCompanionNames).
      const allowedKeys = ["status", "companionNames", "attendingCount"];
      const keysToUpdate = Object.keys(data).filter(k => data[k] !== undefined);
      const isPublicRsvpUpdate = keysToUpdate.every(k => allowedKeys.includes(k));
      
      if (!isPublicRsvpUpdate) {
        return NextResponse.json({ error: "Unauthorized field update" }, { status: 401 });
      }

      const ip = getClientIp(req);
      if (!checkRateLimit(ip, "guest-rsvp", PUBLIC_RSVP_UPDATES_PER_MINUTE, 60 * 1000)) {
        return NextResponse.json(
          { error: "Demasiadas tentativas. Aguarde um momento antes de tentar novamente." },
          { status: 429 }
        );
      }

      if (isRsvpDeadlinePassed(guest.invitation)) {
        return NextResponse.json({ 
          error: "RSVP_DEADLINE_PASSED", 
          message: "O período de confirmação de presença (RSVP) já encerrou." 
        }, { status: 400 });
      }

      // Validate the answer
      const restrictedData: { status?: string; respondedAt?: Date; companionNames?: string | null; attendingCount?: number | null } = {};

      if (data.attendingCount !== undefined) {
        if (!guest.invitation.askAttendingCount) {
          return NextResponse.json({ error: "Unauthorized field update" }, { status: 401 });
        }
        const attendingCount = normalizeAttendingCount(data.attendingCount, guest.count);
        if (attendingCount === undefined) {
          return NextResponse.json({ error: "Número de pessoas inválido." }, { status: 400 });
        }
        restrictedData.attendingCount = attendingCount;
      }

      if (data.companionNames !== undefined) {
        if (!guest.invitation.askCompanionNames) {
          return NextResponse.json({ error: "Unauthorized field update" }, { status: 401 });
        }
        // One name per other person coming, fewer if they said fewer.
        const coming = peopleComing({ count: guest.count, attendingCount: restrictedData.attendingCount !== undefined ? restrictedData.attendingCount : guest.attendingCount });
        const companionNames = serializeCompanionNames(data.companionNames, coming);
        if (companionNames === undefined) {
          return NextResponse.json({ error: "Nomes dos acompanhantes inválidos." }, { status: 400 });
        }
        restrictedData.companionNames = companionNames;
      }

      if (data.status !== undefined) {
        const allowedStatuses = ["CONFIRMED", "DECLINED", "PENDING"];
        if (!allowedStatuses.includes(data.status)) {
          return NextResponse.json({ error: "Status de confirmação inválido" }, { status: 400 });
        }
        restrictedData.status = data.status;
        if (data.status === "CONFIRMED" || data.status === "DECLINED") {
          restrictedData.respondedAt = new Date();
        }
      }

      const updated = await prisma.guest.update({
        where: { id },
        data: restrictedData
      });

      const isNewRsvpDecision =
        (restrictedData.status === "CONFIRMED" || restrictedData.status === "DECLINED") &&
        restrictedData.status !== guest.status;

      let whatsappReplyQueued = false;
      if (
        isNewRsvpDecision &&
        guest.invitation.notifyGuestOnRsvp !== false &&
        guest.phone &&
        checkRateLimit(guest.id, "rsvp-notify", RSVP_NOTIFICATIONS_PER_GUEST_PER_HOUR, 60 * 60 * 1000)
      ) {
        // Drawing the card and the round-trip to Evolution API take seconds;
        // run them after the response so the guest's RSVP button doesn't
        // wait on (or fail with) the WhatsApp reply. The response flags that
        // one is on its way so the invite can tell the guest to expect it.
        whatsappReplyQueued = true;
        const phone = guest.phone;
        const status = restrictedData.status as "CONFIRMED" | "DECLINED";
        after(async () => {
          try {
            const invitation = toClientInvitation(guest.invitation);
            const message = buildRsvpStatusMessage(status, {
              guestName: guest.name,
              brideName: guest.invitation.brideName,
              groomName: guest.invitation.groomName,
              nameOrder: guest.invitation.nameOrder,
              eventDate: guest.invitation.eventDate,
              location: guest.invitation.location,
              programText: buildProgramText(invitation),
              template: status === "CONFIRMED" ? guest.invitation.rsvpConfirmedTemplate : guest.invitation.rsvpDeclinedTemplate,
              companionNames: updated.companionNames,
            });

            // A confirmation also gets the guest's personalised card (the text
            // becomes its caption). Any failure drawing or sending it falls
            // back to the plain text, so the guest always hears back.
            let result: WhatsAppResult | null = null;
            let image: Buffer | null = null;
            const fileName = `convite-${guest.slug || "confirmado"}.png`;
            const cardStyle = resolveRsvpCardStyle(guest.invitation.rsvpCardStyle);
            if (status === "CONFIRMED" && cardStyle !== "none") {
              try {
                image = await renderRsvpCard(buildRsvpCardData(invitation, { name: guest.name, count: peopleComing(updated) }, cardStyle));
                result = await sendWhatsAppImage({
                  recipient: phone,
                  image,
                  caption: message,
                  fileName,
                });
              } catch (cardError) {
                logError("RSVP Card", cardError);
              }
            }
            if (!result?.success) {
              result = await sendWhatsApp({ recipient: phone, message });
            }

            await prisma.sentMessage.create({
              data: {
                guestId: guest.id,
                invitationId: guest.invitationId,
                channel: "WHATSAPP",
                recipient: phone,
                message,
                status: result.success ? "SENT" : "FAILED", // provider-agnostic; see src/lib/sent-message-status.ts
                messageId: result.messageId,
              }
            });
            // So the reply still reaches them: the couple get it to forward by hand.
            if (!result.success) {
              await forwardFailedToCouple({
                couplePhonesJson: guest.invitation.countdownRecipientPhones,
                guestName: guest.name,
                guestPhone: phone,
                kind: status,
                message,
                image: image ? { data: image, fileName } : null,
                notOnWhatsApp: result.notOnWhatsApp,
              });
            }
          } catch (notifyError) {
            logError("RSVP Auto-Notify", notifyError);
          }
        });
      }

      return NextResponse.json(whatsappReplyQueued ? { ...updated, whatsappReply: "SENDING" } : updated);
    }

    // Authenticated owner flow: verify ownership, then validate & whitelist allowed fields
    if (guest.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // A plain scalar shape, not Prisma.Guest(Unchecked)UpdateInput - fields
    // here are both written (simple assignment) and read back (e.g.
    // ownerData.count below) for validation, which Prisma's write-op union
    // types (number | IntFieldUpdateOperationsInput, etc.) don't support.
    const ownerData: {
      name?: string;
      phone?: string | null;
      count?: number;
      status?: string;
      slug?: string;
      tableId?: string | null;
      groupId?: string | null;
      message?: string | null;
      companionNames?: string | null;
      attendingCount?: number | null;
    } = {};

    if (data.name !== undefined) {
      if (typeof data.name !== "string" || data.name.trim().length < 2 || data.name.trim().length > 100) {
        return NextResponse.json({ error: "O nome deve ter entre 2 e 100 caracteres." }, { status: 400 });
      }
      ownerData.name = data.name.trim();
    }

    if (data.phone !== undefined && data.phone !== null && data.phone !== "") {
      const phoneValidation = validateMozambicanPhone(String(data.phone));
      if (!phoneValidation.valid) {
        return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
      }
      ownerData.phone = phoneValidation.cleanPhone;
    } else if (data.phone === null || data.phone === "") {
      ownerData.phone = null;
    }

    if (data.count !== undefined) {
      const countNum = Number(data.count);
      if (!Number.isInteger(countNum) || countNum < 0 || countNum > 30) {
        return NextResponse.json({ error: "Quantidade de convidados inválida (0–30)." }, { status: 400 });
      }

      ownerData.count = countNum;
    }

    if (data.status !== undefined) {
      const allowedStatuses = ["CONFIRMED", "DECLINED", "PENDING"];
      if (!allowedStatuses.includes(data.status)) {
        return NextResponse.json({ error: "Estado de confirmação inválido." }, { status: 400 });
      }
      ownerData.status = data.status;
    }

    if (data.slug !== undefined) {
      const customSlug = typeof data.slug === "string" ? data.slug.trim() : "";
      if (!customSlug) {
        return NextResponse.json({ error: "O link não pode ficar vazio." }, { status: 400 });
      }
      // The edit form sends the current link back unchanged; only a link the
      // owner actually changed is replaced, and like every guest link it
      // gets a random code on the end so it can't be guessed.
      if (slugifyName(customSlug) !== guest.slug) {
        ownerData.slug = await generateUniqueGuestSlug(guest.invitationId, customSlug);
      }
    }

    if (data.tableId !== undefined) {
      ownerData.tableId = data.tableId || null;
    }

    if (data.groupId !== undefined) {
      const groupId = data.groupId ? String(data.groupId) : null;
      if (groupId) {
        const group = await prisma.guestGroup.findUnique({ where: { id: groupId } });
        if (!group || group.invitationId !== guest.invitationId) {
          return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
        }
      }
      ownerData.groupId = groupId;
    }

    if (data.message !== undefined) {
      ownerData.message = data.message ? String(data.message).trim() : null;
    }

    // The owner can name the others in the party whatever the
    // askCompanionNames setting (e.g. for a guest who confirmed by phone).
    // Other edits (a status change, a table) send the stored value back as
    // is; that's left alone rather than re-checked.
    if (data.companionNames !== undefined && data.companionNames !== guest.companionNames) {
      const companionNames = serializeCompanionNames(data.companionNames, ownerData.count ?? guest.count);
      if (companionNames === undefined) {
        return NextResponse.json({ error: "Nomes dos acompanhantes inválidos (no máximo um por cada pessoa além do convidado)." }, { status: 400 });
      }
      ownerData.companionNames = companionNames;
    }

    // How many are coming, when fewer than invited: the owner can set it
    // whatever askAttendingCount (a guest who answered by phone). As with the
    // names, an unchanged value sent back by another edit is left alone,
    // except that a smaller party can make it "everyone".
    const newCount = ownerData.count ?? guest.count;
    if (data.attendingCount !== undefined && data.attendingCount !== guest.attendingCount) {
      const attendingCount = normalizeAttendingCount(data.attendingCount, newCount);
      if (attendingCount === undefined) {
        return NextResponse.json({ error: `Quantos vêm: de 1 a ${newCount}.` }, { status: 400 });
      }
      ownerData.attendingCount = attendingCount;
    } else if (ownerData.count !== undefined && guest.attendingCount != null && guest.attendingCount >= ownerData.count) {
      ownerData.attendingCount = null;
    }

    const updated = await prisma.guest.update({
      where: { id },
      data: ownerData
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.guest.findUnique({ where: { id }, include: { invitation: true } }),
      (guest) => guest.invitation.userId
    );
    if (response) return response;

    // Hard delete the guest directly
    await prisma.guest.delete({
      where: { id }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Error" }, { status: 500 });
  }
}
