import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { adminPhones } from "@/lib/admin-phones";
import { phoneHasAccount } from "@/lib/login-phones";
import { validateMozambicanPhone } from "@/lib/phone";
import { logError, logInfo } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

async function readPhone(req: Request) {
  const body = await req.json().catch(() => null);
  return validateMozambicanPhone(typeof body?.phone === "string" ? body.phone : "");
}

// Being an admin goes by the account's own number (src/lib/admin-auth.ts), so
// admin accounts and admin numbers stay out of sharing and handing over.
const ADMIN_REFUSAL = "Uma conta de administração só pode ter o seu próprio número.";
const isAdminNumber = (...phones: string[]) => phones.some((p) => adminPhones().includes(p));

/**
 * Adds another number that logs in to the customer's account (`{ phone }`),
 * by WhatsApp code like their own (src/lib/login-phones.ts).
 */
export async function POST(req: Request, { params }: Params) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const phone = await readPhone(req);
  if (!phone.valid) return NextResponse.json({ error: phone.error }, { status: 400 });
  try {
    const customer = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true } });
    if (!customer) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    if (isAdminNumber(customer.phone, phone.cleanPhone)) return NextResponse.json({ error: ADMIN_REFUSAL }, { status: 400 });
    const taken = NextResponse.json({ error: "Esse número já tem conta." }, { status: 409 });
    if (await phoneHasAccount(phone.cleanPhone)) return taken;
    try {
      await prisma.loginPhone.create({ data: { phone: phone.cleanPhone, userId: id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return taken;
      throw error;
    }
    logInfo("Admin", `Cliente ${id} (${customer.phone}): número ${phone.cleanPhone} adicionado.`);
    return NextResponse.json({ phone: phone.cleanPhone }, { status: 201 });
  } catch (error) {
    logError("Add customer phone", error);
    return NextResponse.json({ error: "Erro ao adicionar o número." }, { status: 500 });
  }
}

/**
 * Makes an added number (`{ phone }`) the account's own, handing the account
 * over to whoever has it. The number it had stays as an added one, which can
 * then be taken off. Sessions carry the account's number, so they all end.
 */
export async function PUT(req: Request, { params }: Params) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const phone = await readPhone(req);
  if (!phone.valid) return NextResponse.json({ error: phone.error }, { status: 400 });
  try {
    const customer = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true } });
    if (!customer) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    if (isAdminNumber(customer.phone, phone.cleanPhone)) return NextResponse.json({ error: ADMIN_REFUSAL }, { status: 400 });
    const changed = await prisma.$transaction(async (tx) => {
      const { count } = await tx.loginPhone.deleteMany({ where: { phone: phone.cleanPhone, userId: id } });
      if (count === 0) return false;
      await tx.user.update({ where: { id }, data: { phone: phone.cleanPhone, sessionVersion: { increment: 1 } } });
      await tx.loginPhone.create({ data: { phone: customer.phone, userId: id } });
      return true;
    });
    if (!changed) return NextResponse.json({ error: "Número não encontrado nesta conta." }, { status: 404 });
    logInfo("Admin", `Cliente ${id}: número principal ${customer.phone} → ${phone.cleanPhone}.`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Change customer main phone", error);
    return NextResponse.json({ error: "Erro ao mudar o número principal." }, { status: 500 });
  }
}

/**
 * Takes an added number (`{ phone }`) off the account; never the customer's
 * own. Sessions don't say which number opened them, so every session of the
 * account ends: otherwise that phone would stay logged in.
 */
export async function DELETE(req: Request, { params }: Params) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const phone = await readPhone(req);
  if (!phone.valid) return NextResponse.json({ error: phone.error }, { status: 400 });
  try {
    const removed = await prisma.$transaction(async (tx) => {
      const { count } = await tx.loginPhone.deleteMany({ where: { phone: phone.cleanPhone, userId: id } });
      if (count > 0) await tx.user.update({ where: { id }, data: { sessionVersion: { increment: 1 } } });
      return count > 0;
    });
    if (!removed) return NextResponse.json({ error: "Número não encontrado nesta conta." }, { status: 404 });
    logInfo("Admin", `Cliente ${id}: número ${phone.cleanPhone} retirado.`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Remove customer phone", error);
    return NextResponse.json({ error: "Erro ao retirar o número." }, { status: 500 });
  }
}
