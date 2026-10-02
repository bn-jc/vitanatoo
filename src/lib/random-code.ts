import { randomInt } from "crypto";

const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

/** Length of the random code on the end of guest and preview links. 26⁸ is
 * about 200 billion possibilities, far too many to find one by trying. */
export const RANDOM_CODE_LENGTH = 8;

/** A random run of lowercase letters, e.g. "yeuejhjs", drawn with a
 * cryptographic RNG. Server-only (node `crypto`). It's what keeps guest links
 * (`/sabado/ana-silva-yeuejhjs`) and the preview link
 * (`/sabado/preview-yeuejhjs`) from being guessed. */
export function randomCode(length = RANDOM_CODE_LENGTH): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}
