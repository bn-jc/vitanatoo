import type { InvitationType } from "./invitation-types";

/** The story a new wedding starts with, until the couple write theirs. */
export const DEFAULT_STORY = "Tudo começou com um olhar, um sorriso e a certeza de que tínhamos encontrado algo especial.";

/** A wedding anniversary's own words, in place of the template's, which are about getting married. */
export const ANNIVERSARY_STARTER_WORDS = {
  message: "O tempo passou a correr, e cada dia lado a lado valeu a pena. Venham celebrar connosco!",
  coupleTitle: "Voltávamos a Dizer Sim",
  coupleSubtitle: "Um dia de cada vez, sempre a dois",
  storyContent: DEFAULT_STORY,
} as const;

/** The hero's quote when the invitation has no message of its own. */
export function defaultHeroMessage(type: InvitationType): string {
  if (type === "anniversary") return ANNIVERSARY_STARTER_WORDS.message;
  return type === "birthday"
    ? "A sua presença vai tornar este dia ainda mais especial. Venha celebrar connosco!"
    : "A nossa jornada juntos está prestes a começar um novo capítulo, e a vossa presença tornará este momento inesquecível.";
}
