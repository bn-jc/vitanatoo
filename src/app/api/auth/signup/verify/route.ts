import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyOtpCode, validateMozambicanPhone } from "@/lib/sms";
import { logError } from "@/lib/logger";
import { login } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { notifyAdmins } from "@/lib/email";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2, R2_BUCKET } from "@/lib/r2";
import { sanitizeString } from "@/lib/sanitize";

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip, "signup_verify", 10, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de verificação. Aguarde um momento." },
        { status: 429 }
      );
    }

    const { phone, name, password, code } = await req.json();

    if (!phone || !code) {
      return NextResponse.json(
        { error: "Número de telemóvel e código são obrigatórios." },
        { status: 400 }
      );
    }

    if (!password || password.trim().length < 6) {
      return NextResponse.json(
        { error: "A palavra-passe deve ter pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const phoneValidation = validateMozambicanPhone(phone);
    if (!phoneValidation.valid) {
      return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
    }
    const { cleanPhone } = phoneValidation;

    // Check if the user was already created (concurrency safety)
    const existing = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return NextResponse.json({ error: "Este número já está registado." }, { status: 400 });
    }

    // Retrieve the OTP record
    const otpEntry = await prisma.otpVerification.findUnique({
      where: { phone: cleanPhone },
    });

    if (!otpEntry) {
      return NextResponse.json(
        { error: "Código de verificação inválido ou expirado." },
        { status: 400 }
      );
    }

    // Lockout check
    if (otpEntry.lockedUntil && new Date() < new Date(otpEntry.lockedUntil)) {
      const remainingMs = new Date(otpEntry.lockedUntil).getTime() - Date.now();
      const remainingMinutes = Math.ceil(remainingMs / 60000);
      return NextResponse.json(
        {
          error: `Código bloqueado devido a demasiadas tentativas incorretas. Tente novamente em ${remainingMinutes} minuto(s) ou peça um novo código.`,
          lockedMinutes: remainingMinutes,
        },
        { status: 423 }
      );
    }

    // Expiration check
    if (new Date() > new Date(otpEntry.expiresAt)) {
      await prisma.otpVerification
        .delete({ where: { phone: cleanPhone } })
        .catch(e => console.error("Failed to delete expired OTP entry:", e));

      return NextResponse.json(
        { error: "Código de verificação expirado. Por favor, peça um novo." },
        { status: 400 }
      );
    }

    // Verify code matching
    const isMatch = await verifyOtpCode(code.trim(), otpEntry.code);

    if (!isMatch) {
      const newAttempts = otpEntry.attempts + 1;
      const shouldLock = newAttempts >= MAX_ATTEMPTS;

      await prisma.otpVerification.update({
        where: { phone: cleanPhone },
        data: {
          attempts: newAttempts,
          lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : undefined,
        },
      });

      if (shouldLock) {
        return NextResponse.json(
          {
            error: `Código bloqueado após ${MAX_ATTEMPTS} tentativas incorretas. Aguarde 15 minutos ou peça um novo código.`,
            lockedMinutes: 15,
          },
          { status: 423 }
        );
      }

      const remaining = MAX_ATTEMPTS - newAttempts;
      return NextResponse.json(
        { error: `Código de verificação incorreto. ${remaining} tentativa(s) restante(s).`, attemptsRemaining: remaining },
        { status: 400 }
      );
    }

    // Code is valid — delete the OTP record
    await prisma.otpVerification.delete({ where: { phone: cleanPhone } });

    // Hash the password and create the user
    const cleanName = name ? sanitizeString(name) : undefined;
    const hashedPassword = await bcrypt.hash(password.trim(), 10);

    const user = await prisma.user.create({
      data: {
        phone: cleanPhone,
        name: cleanName,
        password: hashedPassword,
      },
    });

    // Create user folder on R2 for media organisation
    try {
      await r2.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET,
          Key: `users/${user.id}/`,
          Body: "",
          ContentType: "application/x-directory",
        })
      );
    } catch (e) {
      logError("Signup R2 folder", e);
    }

    // Notify admins asynchronously
    notifyAdmins(
      "Novo Registo de Utilizador 🆕",
      `
        <p>Um novo utilizador registou-se com sucesso na plataforma <strong>Vitana</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 1.5rem 0;">
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563; width: 120px;">Nome:</td>
            <td style="padding: 0.5rem 0; color: #1f2937;">${user.name || "Não fornecido"}</td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Telemóvel:</td>
            <td style="padding: 0.5rem 0; color: #1f2937;">${user.phone}</td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Data de Registo:</td>
            <td style="padding: 0.5rem 0; color: #1f2937;">${new Date(user.createdAt).toLocaleString("pt-PT")}</td>
          </tr>
        </table>
        <a href="https://vitana.rsvp/dashboard/admin" class="btn">Ir para o Painel</a>
      `
    ).catch(e => logError("Signup admin notification", e));

    // Establish session cookie directly for the user
    await login({ id: user.id, phone: user.phone, name: user.name, role: user.role });

    return NextResponse.json({
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role }
    });
  } catch (error) {
    logError("Signup verify route", error);
    return NextResponse.json({ error: "Erro ao criar conta." }, { status: 500 });
  }
}
