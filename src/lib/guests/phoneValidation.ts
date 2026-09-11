export function validateMZPhoneClient(phone: string): string | null {
  let clean = phone.replace(/\D/g, "");
  if (clean.length === 0) return null;

  if (clean.startsWith("258") && clean.length === 12) {
    clean = clean.slice(3);
  }

  const prefixes = ["82", "83", "84", "85", "86", "87"];
  const hasValidPrefix = prefixes.some((p) => clean.startsWith(p));

  if (clean.length !== 9 || !hasValidPrefix) {
    return "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos das redes Vodacom (84/85), TMCel (82/83) ou Movitel (86/87).";
  }

  return null;
}
