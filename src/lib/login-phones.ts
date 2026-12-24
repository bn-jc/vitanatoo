/**
 * Which account a phone logs in to on the shared app (INSTANCE_MODE=platform):
 * the one whose own number it is (`User.phone`), or the one it was added to
 * from /admin (`LoginPhone`), e.g. the other partner's. Everyone who logs in
 * to an account sees and can do the same things.
 */
import type { User } from "@prisma/client";
import { prisma } from "@/lib/db";
import { adminPhones } from "@/lib/admin-phones";

export async function findAccountByPhone(phone: string): Promise<User | null> {
  const own = await prisma.user.findUnique({ where: { phone } });
  if (own) return own;
  const extra = await prisma.loginPhone.findUnique({ where: { phone }, include: { user: true } });
  // An admin is known by their account's own number, so another number
  // logging in to it would open /admin to whoever holds that phone.
  if (!extra || adminPhones().includes(extra.user.phone)) return null;
  return extra.user;
}

/** Whether the number already belongs to an account, as its own or as an added one. */
export async function phoneHasAccount(phone: string): Promise<boolean> {
  const [own, extra] = await Promise.all([
    prisma.user.findUnique({ where: { phone }, select: { id: true } }),
    prisma.loginPhone.findUnique({ where: { phone }, select: { phone: true } }),
  ]);
  return !!own || !!extra;
}
