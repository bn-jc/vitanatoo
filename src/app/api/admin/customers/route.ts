import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { adminPhones } from "@/lib/admin-phones";
import { handleProblem } from "@/lib/customer-handle";
import { phoneHasAccount } from "@/lib/login-phones";
import { validateMozambicanPhone } from "@/lib/phone";
import { logError } from "@/lib/logger";

const MIN_PASSWORD_LENGTH = 6;

/**
 * Creates a customer's account on the shared app (INSTANCE_MODE=platform)
 * for them, as they could at /criar-conta: the handle in their links
 * (vitana.rsvp/{handle}/…), the phone they log in with (by WhatsApp code;
 * the shared app has no passwords) and optionally their name and email.
 * Called by us: from /admin, or with `Authorization: Bearer $ADMIN_SECRET`.
 * Doesn't exist on any other kind of deployment.
 */
export async function POST(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const handle = text("handle").toLowerCase();
  const password = text("password");
  const name = text("name") || null;
  const email = text("email") || null;

  const problem = handleProblem(handle);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  const phone = validateMozambicanPhone(text("phone"));
  if (!phone.valid) return NextResponse.json({ error: phone.error }, { status: 400 });
  if (password && password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: `A palavra-passe deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.` }, { status: 400 });
  }

  try {
    const taken = await prisma.user.findFirst({
      where: { OR: [{ handle }, { phone: phone.cleanPhone }] },
      select: { handle: true },
    });
    if (taken) {
      const what = taken.handle === handle ? "Esse nome no link" : "Esse número";
      return NextResponse.json({ error: `${what} já tem conta.` }, { status: 409 });
    }
    if (await phoneHasAccount(phone.cleanPhone)) {
      return NextResponse.json({ error: "Esse número já tem conta." }, { status: 409 });
    }
    const user = await prisma.user.create({
      data: { handle, phone: phone.cleanPhone, password: password ? await bcrypt.hash(password, 10) : null, name, email },
      select: { id: true, handle: true, phone: true, name: true },
    });
    return NextResponse.json({ customer: user }, { status: 201 });
  } catch (error) {
    logError("Create customer", error);
    return NextResponse.json({ error: "Erro ao criar a conta." }, { status: 500 });
  }
}

/** The newest 500 customers (and how many there are), with their invitations: /admin's list. */
export async function GET(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  try {
    const total = await prisma.user.count();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true, handle: true, name: true, phone: true, email: true, createdAt: true, planId: true, planGrantedAt: true,
        loginPhones: { orderBy: { createdAt: "asc" }, select: { phone: true } },
        invitations: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true, title: true, type: true, status: true, eventDate: true, slug: true, ownerHandle: true, previewCode: true,
            brideName: true, groomName: true, honoreeName: true,
            _count: { select: { guests: true } },
          },
        },
      },
    });
    const parties = await prisma.guest.groupBy({
      by: ["invitationId"],
      where: { invitation: { userId: { in: users.map((u) => u.id) } } },
      _sum: { count: true },
    });
    const people = new Map(parties.map((p) => [p.invitationId, p._sum.count ?? 0]));
    const admins = adminPhones();
    return NextResponse.json({
      total,
      customers: users.map(({ loginPhones, ...u }) => ({
        ...u,
        isAdmin: admins.includes(u.phone),
        extraPhones: loginPhones.map((p) => p.phone),
        invitations: u.invitations.map(({ _count, ...inv }) => ({ ...inv, guests: _count.guests, people: people.get(inv.id) ?? 0 })),
      })),
    });
  } catch (error) {
    logError("List customers", error);
    return NextResponse.json({ error: "Erro ao carregar os clientes." }, { status: 500 });
  }
}
