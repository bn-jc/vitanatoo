import type { KeyboardEvent } from "react";

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * For a role="tablist" or role="menu": the arrow keys (and Home/End) move the
 * focus between its items, wrapping round. Enter then opens the one in focus.
 */
export function itemKeys(e: KeyboardEvent<HTMLElement>) {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"], [role="menuitem"]')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  const step = STEP[e.key];
  const to = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : step && at >= 0 ? (at + step + items.length) % items.length : -1;
  if (to < 0 || !items[to]) return;
  e.preventDefault();
  items[to].focus();
}
