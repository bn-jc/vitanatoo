import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/apiAuth";
import { login } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";

/**
 * Changes the logged-in owner's password from the profile page, given the
 * current one. (Forgotten passwords go through /api/auth/reset-password.)
 */
export async function POST(request: Request) {
  try {
    const { session, response } = await requireSession();
    if (response) return response;

    if (!checkRateLimit(session.user.id, "change_password", 10, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "Demasiadas tentativas. Aguarde alguns minutos." }, { status: 429 });
    }

    const { currentPassword, newPassword } = await request.json();
    if (typeof newPassword !== "string" || newPassword.trim().length < 6) {
      return NextResponse.json({ error: "A nova palavra-passe deve ter pelo menos 6 caracteres." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.password || typeof currentPassword !== "string" || !(await bcrypt.compare(currentPassword, user.password))) {
      return NextResponse.json({ error: "A palavra-passe atual está incorreta." }, { status: 400 });
    }

    // Bumping sessionVersion logs out every other device (a stolen cookie
    // included); this one gets a fresh cookie under the new version.
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(newPassword.trim(), 10), sessionVersion: { increment: 1 } },
    });
    await login(updated);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Change password", error);
    return NextResponse.json({ error: "Erro ao mudar a palavra-passe." }, { status: 500 });
  }
}
