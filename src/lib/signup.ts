/**
 * Signing up on the shared app (INSTANCE_MODE=platform, /criar-conta): what a
 * new account needs, checked the same way by the live check, the code
 * request and the account creation. The phone is proved by a WhatsApp code
 * (src/lib/login-code.ts); there's no password.
 */
import { prisma } from "@/lib/db";
import { HANDLE_MAX_LENGTH, handleProblem } from "@/lib/customer-handle";
import { phoneHasAccount } from "@/lib/login-phones";
import { validateMozambicanPhone } from "@/lib/phone";
import { slugifyName } from "@/lib/slug";
import { validateEmail, validateName } from "@/lib/validation";

export interface SignupInput {
  name: string;
  phone: string;
  email: string;
  handle: string;
}

export type SignupField = keyof SignupInput;
export type SignupProblems = Partial<Record<SignupField, string>>;

/** The form's values, trimmed and normalised, with what's wrong with each (empty when nothing). */
export function readSignup(body: Record<string, unknown>): { input: SignupInput; problems: SignupProblems } {
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const phoneCheck = validateMozambicanPhone(text("phone"));
  const input: SignupInput = {
    name: text("name").replace(/\s+/g, " "),
    phone: phoneCheck.valid ? phoneCheck.cleanPhone : text("phone"),
    email: text("email").toLowerCase(),
    handle: text("handle").toLowerCase(),
  };
  const problems: SignupProblems = {};
  const nameProblem = validateName(input.name, true);
  if (nameProblem) problems.name = nameProblem;
  if (!phoneCheck.valid) problems.phone = phoneCheck.error;
  const emailProblem = validateEmail(input.email, true);
  if (emailProblem) problems.email = emailProblem;
  const handle = handleProblem(input.handle);
  if (handle) problems.handle = handle;
  return { input, problems };
}

/** What's already taken: an account with this phone, or this link name. */
export async function takenProblems(input: Pick<SignupInput, "phone" | "handle">): Promise<SignupProblems> {
  const problems: SignupProblems = {};
  const [byPhone, byHandle] = await Promise.all([
    input.phone ? phoneHasAccount(input.phone) : false,
    input.handle ? prisma.user.findUnique({ where: { handle: input.handle }, select: { id: true } }) : null,
  ]);
  if (byPhone) problems.phone = "Este número já tem conta. Entre com ele.";
  if (byHandle) problems.handle = "Este endereço já está em uso.";
  return problems;
}

/** Link names to offer from the person's name: "luisa-chambule", "luisa", "luisa-chambule-2027"… */
export function handleCandidates(name: string, year = new Date().getFullYear()): string[] {
  const full = slugifyName(name, "").slice(0, HANDLE_MAX_LENGTH).replace(/-+$/, "");
  const parts = full.split("-").filter(Boolean);
  const first = parts[0] ?? "";
  const pairs = parts.length > 1 ? [`${first}-${parts[parts.length - 1]}`] : [];
  const raw = [full, ...pairs, first, `${full}-${year + 1}`, `${first}-${year + 1}`, `${full}-convites`];
  return [...new Set(raw)].filter((h) => h && !handleProblem(h));
}

/** Up to three free link names for this name, none of them taken. */
export async function freeHandleSuggestions(name: string, except?: string): Promise<string[]> {
  const candidates = handleCandidates(name).filter((h) => h !== except);
  if (candidates.length === 0) return [];
  const taken = await prisma.user.findMany({ where: { handle: { in: candidates } }, select: { handle: true } });
  const takenSet = new Set(taken.map((u) => u.handle));
  return candidates.filter((h) => !takenSet.has(h)).slice(0, 3);
}
