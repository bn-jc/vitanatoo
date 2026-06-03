import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { login } from "@/lib/auth";
import { sanitizeString } from "@/lib/sanitize";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyAdmins } from "@/lib/email";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2, R2_BUCKET } from "@/lib/r2";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
    if (!checkRateLimit(ip, "signup", 3)) {
      return NextResponse.json({ error: "Demasiadas tentativas de registo. Aguarde um momento antes de tentar novamente." }, { status: 429 });
    }

    const { phone, password, name } = await req.json();

    if (!phone || !password) {
      return NextResponse.json({ error: "Número e senha são obrigatórios" }, { status: 400 });
    }

    let cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.startsWith("258") && cleanPhone.length === 12) {
      cleanPhone = cleanPhone.slice(3);
    }

    const validPrefixes = ["82", "83", "84", "85", "86", "87"];
    const hasValidPrefix = validPrefixes.some(p => cleanPhone.startsWith(p));

    if (cleanPhone.length !== 9 || !hasValidPrefix) {
      return NextResponse.json({ error: "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos das redes Vodacom (84/85), TMCel (82/83) ou Movitel (86/87)." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { phone: cleanPhone }
    });

    if (existing) {
      return NextResponse.json({ error: "Este número já está registado" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const cleanName = name ? sanitizeString(name) : undefined;

    const user = await prisma.user.create({
      data: {
        phone: cleanPhone,
        password: hashedPassword,
        name: cleanName
      }
    });

    // Create user folder on R2 for media organization
    try {
      const folderCommand = new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: `users/${user.id}/`,
        Body: "",
        ContentType: "application/x-directory"
      });
      await r2.send(folderCommand);
    } catch (e) {
      console.error("Failed to create user directory on R2:", e);
    }

    // Notify administrators asynchronously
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
    ).catch(e => console.error("Failed to dispatch signup email notification:", e));

    await login({ id: user.id, phone: user.phone, name: user.name, role: user.role });

    return NextResponse.json({ 
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role } 
    });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json({ error: "Erro ao criar conta" }, { status: 500 });
  }
}
