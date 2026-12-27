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
    const payTo = plansApply() && !plan ? await getPaymentAccounts() : null;
    return NextResponse.json({
      user,
      // Only on the shared app, which has plans (src/lib/plan-limits.ts): null with none yet.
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
