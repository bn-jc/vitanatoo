import type { KeyboardEvent } from "react";

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** For a role="radiogroup" of buttons: the arrow keys go to the next choice and choose it, as in a real radio group. */
export function radioKeys(e: KeyboardEvent<HTMLElement>) {
  const step = STEP[e.key];
  if (!step) return;
  const radios = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not([disabled])')];
  const at = radios.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  e.preventDefault();
  const next = radios[(at + step + radios.length) % radios.length];
  next.focus();
  next.click();
}

/** One Tab stop per group: the chosen one, or the first while none is. */
export const radioTabIndex = (checked: boolean, isFirst: boolean, anyChecked: boolean) => (checked || (isFirst && !anyChecked) ? 0 : -1);
