/** "Rui", "Rui e Sara", "Rui, Sara e Tó": a list of names as a phrase. */
export function namesLine(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
