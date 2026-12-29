import type { Invitation } from "./invitation-model";

type Parents = Pick<Invitation, "showParents" | "groomFather" | "groomMother" | "brideFather" | "brideMother">;

/** The parents' names under the blessing line: fathers then mothers, groom's
 * side | bride's side ("" where a name is missing, so nobody ends up on the
 * other family's side). With only one family named, one name per row, to be
 * centred. Empty when there's none, or the section is off. */
export function parentRows(inv: Parents): string[][] {
  if (inv.showParents === false) return [];
  const rows = [[inv.groomFather, inv.brideFather], [inv.groomMother, inv.brideMother]]
    .map((row) => row.map((name) => name?.trim() || ""))
    .filter((row) => row.some(Boolean));
  const oneFamily = [0, 1].some((side) => rows.every((row) => !row[side]));
  return oneFamily ? rows.map((row) => row.filter(Boolean)) : rows;
}
