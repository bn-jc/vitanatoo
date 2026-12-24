import type { InvitationType } from "./invitation-types";

/** The story a new wedding starts with, until the couple write theirs. */
export const DEFAULT_STORY = "Tudo começou com um olhar, um sorriso e a certeza de que tínhamos encontrado algo especial.";

/** The hero's quote when the invitation has no message of its own. */
export function defaultHeroMessage(type: InvitationType): string {
  return type === "birthday"
    ? "A sua presença vai tornar este dia ainda mais especial. Venha celebrar connosco!"
    : "A nossa jornada juntos está prestes a começar um novo capítulo, e a vossa presença tornará este momento inesquecível.";
}
