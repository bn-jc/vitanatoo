import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { logError } from "@/lib/logger";
import { isAdminAccount } from "@/lib/admin-auth";
import { getPaymentAccounts } from "@/lib/payment-accounts-server";
import { plansApply } from "@/lib/plan-limits";
import { toPlanInfo } from "@/lib/plans";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        phone: true,
        name: true,
        email: true,
        plan: true,
      }
    });

    if (!dbUser) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    // isAdmin: an admin account logged in as itself (links to /admin);
    // actingAdmin: an admin who opened this customer's account to help.
    const isAdmin = !session.admin && (await isAdminAccount());
    const { plan, ...user } = dbUser;
    // Where to pay, while they have something without a plan: an invitation, or nothing yet at all.
    const unpaid = plansApply() && (!plan || (await prisma.invitation.count({ where: { userId: user.id, planId: null } })) > 0);
    const payTo = unpaid ? await getPaymentAccounts() : null;
    return NextResponse.json({
      user,
      // The account's own plan, only on the shared app (src/lib/plan-limits.ts); an invitation's comes with it.
      ...(plansApply() ? { plan: plan ? toPlanInfo(plan) : null } : {}),
      ...(payTo ? { payTo } : {}),
      ...(isAdmin ? { isAdmin: true } : {}),
      ...(session.admin ? { actingAdmin: { name: session.admin.name, phone: session.admin.phone } } : {}),
    });
  } catch (error) {
    logError("Auth me", error);
    return NextResponse.json({ user: session.user });
  }
}
