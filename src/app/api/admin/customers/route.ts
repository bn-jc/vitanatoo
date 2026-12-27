import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { adminPhones } from "@/lib/admin-phones";
import { CUSTOMERS_STEP, findCustomers, type CustomerFilter, type CustomerSort } from "@/lib/admin-customers";
import { handleProblem } from "@/lib/customer-handle";
import { phoneHasAccount } from "@/lib/login-phones";
import { validateMozambicanPhone } from "@/lib/phone";
import { EVENT_TIME_ZONE } from "@/lib/rsvp-deadline";
import { toPlanPaymentInfo } from "@/lib/plan-payments";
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

const FILTERS: CustomerFilter[] = ["all", "no-plan", "unpublished"];
const SORTS: CustomerSort[] = ["newest", "event", "name"];
const oneOf = <T extends string>(options: T[], value: string | null): T => options.find((o) => o === value) ?? options[0];

/**
 * /admin's customers, with their invitations: the first `take` that `q`,
 * `filter` and `plan` find, in `sort` order, plus `keep` (one just changed).
 * `not` leaves one out: whose invitation is being moved. The search looks at
 * every customer, in code rather than SQL, so it ignores accents whatever the
 * database; only the ones shown are then read in full.
 */
export async function GET(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const params = new URL(req.url).searchParams;
  const query = {
    search: params.get("q") ?? "",
    filter: oneOf(FILTERS, params.get("filter")),
    plan: params.get("plan") ?? "",
    sort: oneOf(SORTS, params.get("sort")),
  };
  const take = Math.max(1, Math.floor(Number(params.get("take"))) || CUSTOMERS_STEP);
  const admins = adminPhones();
  try {
    const everyone = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true, handle: true, name: true, phone: true, email: true, planId: true,
        loginPhones: { select: { phone: true } },
        invitations: { select: { title: true, brideName: true, groomName: true, honoreeName: true, status: true, eventDate: true } },
      },
    });
    const listed = everyone.filter((u) => u.id !== params.get("not")).map(({ loginPhones, ...u }) => ({
      ...u,
      isAdmin: admins.includes(u.phone),
      extraPhones: loginPhones.map((p) => p.phone),
      invitations: u.invitations.map((inv) => ({ ...inv, eventDate: inv.eventDate?.toISOString() ?? null })),
    }));
    const today = new Date().toLocaleDateString("en-CA", { timeZone: EVENT_TIME_ZONE });
    const { ids, matching, counts } = findCustomers(listed, query, { take, keep: params.get("keep") ?? undefined, today });

    const [users, parties] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: ids } },
        select: {
          id: true, handle: true, name: true, phone: true, email: true, createdAt: true, planId: true, planGrantedAt: true,
          loginPhones: { orderBy: { createdAt: "asc" }, select: { phone: true } },
          planPayments: {
            where: { status: { not: "PENDING" } },
            orderBy: { createdAt: "desc" },
            select: { id: true, planName: true, amount: true, status: true, method: true, paidAt: true, grantedAt: true },
          },
          invitations: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true, title: true, type: true, status: true, eventDate: true, slug: true, ownerHandle: true, previewCode: true,
              brideName: true, groomName: true, honoreeName: true,
              _count: { select: { guests: true } },
            },
          },
        },
      }),
      prisma.guest.groupBy({
        by: ["invitationId"],
        where: { invitation: { userId: { in: ids } } },
        _sum: { count: true },
      }),
    ]);
    const people = new Map(parties.map((p) => [p.invitationId, p._sum.count ?? 0]));
    const place = new Map(ids.map((id, i) => [id, i]));
    users.sort((a, b) => place.get(a.id)! - place.get(b.id)!);
    return NextResponse.json({
      total: listed.length,
      matching,
      counts,
      customers: users.map(({ loginPhones, planPayments, ...u }) => ({
        ...u,
        payments: planPayments.map(toPlanPaymentInfo),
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
