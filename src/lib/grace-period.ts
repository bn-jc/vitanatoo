import { prisma } from "@/lib/db";

export interface GracePeriodInfo {
  isActive: boolean;
  remainingMs: number;
  gracePeriodHours: number;
}

export async function getGracePeriodHours(): Promise<number> {
  try {
    const config = await prisma.platformConfig.findUnique({ where: { key: "grace_period_hours" } });
    if (config) {
      const val = parseInt(config.value);
      if (!isNaN(val)) return val;
    }
  } catch (error) {
    console.error("Error fetching grace_period_hours:", error);
  }
  return 24; // default
}

export async function getGracePeriodInfo(invitation: { isPaid: boolean; createdAt: Date | string }): Promise<GracePeriodInfo> {
  if (invitation.isPaid) {
    return {
      isActive: false,
      remainingMs: 0,
      gracePeriodHours: 24,
    };
  }

  const graceHours = await getGracePeriodHours();
  const createdDate = typeof invitation.createdAt === 'string' ? new Date(invitation.createdAt) : invitation.createdAt;
  const expiryTime = createdDate.getTime() + graceHours * 60 * 60 * 1000;
  const now = Date.now();
  const remainingMs = Math.max(0, expiryTime - now);
  const isActive = remainingMs > 0;

  return {
    isActive,
    remainingMs,
    gracePeriodHours: graceHours,
  };
}

export async function isInvitationActive(invitation: { isPaid: boolean; createdAt: Date | string }): Promise<boolean> {
  if (invitation.isPaid) return true;
  const info = await getGracePeriodInfo(invitation);
  return info.isActive;
}
