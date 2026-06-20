import { prisma } from "@/lib/db";

export interface GuestLimitCheckResult {
  allowed: boolean;
  currentTotal: number;
  limit: number;
  error?: string;
}

/**
 * Validates whether adding/updating a guest would exceed the maximum guest limit
 * defined for the invitation's payment tier.
 * 
 * @param invitationId - The ID of the invitation to validate.
 * @param newCount - The count (number of persons) of the guest being added/updated.
 * @param excludeGuestId - Optional ID of a guest to exclude from the total count (useful for updates).
 */
export async function checkGuestLimit(
  invitationId: string,
  newCount: number,
  excludeGuestId?: string
): Promise<GuestLimitCheckResult> {
  // 1. Fetch the invitation to check its tier
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId }
  });
  if (!invitation) {
    return { allowed: false, currentTotal: 0, limit: 0, error: "Convite não encontrado." };
  }

  // 2. Determine max guests limit based on tier
  let limit = Infinity;
  if (invitation.tier === "tier1") {
    const config = await prisma.platformConfig.findUnique({ where: { key: "tier1_max_guests" } });
    limit = config ? parseInt(config.value) : 100;
  } else if (invitation.tier === "tier2") {
    const config = await prisma.platformConfig.findUnique({ where: { key: "tier2_max_guests" } });
    limit = config ? parseInt(config.value) : 250;
  }

  if (limit === Infinity) {
    return { allowed: true, currentTotal: 0, limit };
  }

  // 3. Sum the count of all other guests
  const otherGuests = await prisma.guest.findMany({
    where: {
      invitationId,
      NOT: excludeGuestId ? { id: excludeGuestId } : undefined
    },
    select: { count: true }
  });

  const currentTotal = otherGuests.reduce((sum: number, g: { count: number }) => sum + g.count, 0);

  if (currentTotal + newCount > limit) {
    const tierName = invitation.tier === "tier1" ? "Básico" : "Standard";
    return {
      allowed: false,
      currentTotal,
      limit,
      error: `Limite de convidados excedido. O plano ${tierName} permite até ${limit} convidados no total (atualmente tem ${currentTotal} adicionados, tentou adicionar/alterar para ${newCount}). Por favor, faça um upgrade para aumentar o limite.`
    };
  }

  return { allowed: true, currentTotal, limit };
}
