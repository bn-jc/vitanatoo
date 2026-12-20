import { validateMozambicanPhone } from "@/lib/phone";

/** The admin numbers from ADMIN_PHONES (comma-separated), as stored (9 digits). */
export function adminPhones(): string[] {
  return (process.env.ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => validateMozambicanPhone(p.trim()))
    .flatMap((check) => (check.valid ? [check.cleanPhone] : []));
}
