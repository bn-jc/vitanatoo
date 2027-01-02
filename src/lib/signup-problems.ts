import type { SignupField, SignupProblems } from "@/lib/signup";
import { validateMozambicanPhone } from "@/lib/phone";
import { validateEmail, validateName } from "@/lib/validation";

/**
 * Why someone can't get past the sign-up form, as a fixed word for our
 * statistics (trackSignupProblem). Never what they typed: a reason must not
 * carry a number, a name, an email or any part of one.
 */
export type SignupProblemReason =
  | "missing" | "invalid" | "taken"
  // Phone numbers, which is where people were seen to stop.
  | "too_short" | "too_long" | "other_country" | "unknown_prefix"
  // The WhatsApp code.
  | "wrong_or_expired" | "locked" | "too_many_tries" | "send_failed" | "server_error" | "network";

/** What's wrong with a phone number typed in the form, or null when it's a Mozambican mobile. */
export function phoneProblemReason(phone: string): SignupProblemReason | null {
  if (!phone.trim()) return "missing";
  if (validateMozambicanPhone(phone).valid) return null;
  let digits = phone.replace(/\D/g, "").replace(/^00/, "");
  const withCode = /^\s*(\+|00)/.test(phone);
  if (digits.startsWith("258")) digits = digits.slice(3);
  else if (withCode && digits.length >= 3) return "other_country";
  if (digits.length < 9) return "too_short";
  if (digits.length > 9) return "too_long";
  return "unknown_prefix";
}

/** What to tell them about a number that can't have an account: what's wrong with this one, and what a right one looks like. */
export function phoneProblemText(phone: string): string {
  const reason = phoneProblemReason(phone);
  if (reason === "missing") return "Escreva o seu número de telemóvel.";
  if (reason === "other_country") return "Por agora, a conta precisa de um número moçambicano.";
  const digits = phone.replace(/\D/g, "").replace(/^(00)?258/, "");
  // Before counting digits: a landline is short too, and one more wouldn't make it right.
  if (digits.length >= 2 && !/^8[2-7]/.test(digits)) return "Os telemóveis moçambicanos começam por 82, 83, 84, 85, 86 ou 87.";
  const off = digits.length - 9;
  if (off < 0) return `${off === -1 ? "Falta 1 dígito" : `Faltam ${-off} dígitos`}. São 9, como em 84 123 4567.`;
  return `${off === 1 ? "Tem 1 dígito a mais" : `Tem ${off} dígitos a mais`}. São 9, como em 84 123 4567.`;
}

/** Whether theirs may be a number from another country, which only we can help with. */
export function maybeForeignPhone(phone: string): boolean {
  const reason = phoneProblemReason(phone);
  return reason === "other_country" || (!!reason && reason !== "missing" && !/^(00)?(258)?8?$|^(00)?(258)?8[2-7]/.test(phone.replace(/\D/g, "")));
}

/** The reason for each field the form or the server refused. */
export function signupProblemReasons(details: Record<SignupField, string>, problems: SignupProblems): [SignupField, SignupProblemReason][] {
  return (Object.keys(problems) as SignupField[]).filter((f) => problems[f]).map((field) => {
    if (!details[field].trim()) return [field, "missing"];
    if (/já tem conta|já está em uso/.test(problems[field]!)) return [field, "taken"];
    return [field, (field === "phone" && phoneProblemReason(details.phone)) || "invalid"];
  });
}

/** What's wrong in the fields already written in: an empty one isn't a problem while they're still filling the form in. */
export function typedProblemReasons({ name, phone, email }: { name: string; phone: string; email: string }): [SignupField, SignupProblemReason][] {
  const found: [SignupField, SignupProblemReason][] = [];
  if (name.trim() && validateName(name)) found.push(["name", "invalid"]);
  const phoneReason = phone.trim() ? phoneProblemReason(phone) : null;
  if (phoneReason) found.push(["phone", phoneReason]);
  if (email.trim() && validateEmail(email)) found.push(["email", "invalid"]);
  return found;
}

/** Why asking for the code, or checking it, was refused, from the answer's status. */
export function codeProblemReason(status: number): SignupProblemReason {
  if (status === 400) return "wrong_or_expired";
  if (status === 409) return "taken";
  if (status === 423) return "locked";
  if (status === 429) return "too_many_tries";
  if (status === 502) return "send_failed";
  return "server_error";
}
