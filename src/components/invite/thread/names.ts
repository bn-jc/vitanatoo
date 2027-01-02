/** The first name alone, for where it's drawn as large as it fits. */
export const firstWord = (name: string) => name.trim().split(/\s+/)[0] ?? "";
