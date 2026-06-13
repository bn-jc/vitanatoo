import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sanitizeString } from "@/lib/sanitize";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyAdmins } from "@/lib/email";
import { validateMozambicanPhone } from "@/lib/sms";
import { logError } from "@/lib/logger";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2, R2_BUCKET } from "@/lib/r2";
import bcrypt from "bcryptjs";
import { login } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip, "signup", 3)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de registo. Aguarde um momento antes de tentar novamente." },
        { status: 429 }
      );
    }

    const { phone, name, password } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Número de telemóvel é obrigatório." }, { status: 400 });
    }

    if (!password || password.trim().length < 6) {
      return NextResponse.json({ error: "A palavra-passe deve ter pelo menos 6 caracteres." }, { status: 400 });
    }

    const phoneValidation = validateMozambicanPhone(phone);
    if (!phoneValidation.valid) {
      return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
    }
    const { cleanPhone } = phoneValidation;

    const existing = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return NextResponse.json({ error: "Este número já está registado." }, { status: 400 });
    }

    const cleanName = name ? sanitizeString(name) : undefined;
    const hashedPassword = await bcrypt.hash(password.trim(), 10);

    // Create user with hashed password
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

    // Notify admins asynchronously (fire and forget)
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
    logError("Signup route", error);
    return NextResponse.json({ error: "Erro ao criar conta." }, { status: 500 });
  }
}
