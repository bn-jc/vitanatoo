"use client";
import { useState } from "react";

/**
 * `busy` while an async action runs, for a button's spinner and `disabled`:
 * `run(action)` sets it, awaits the action and clears it however it ends.
 */
export function useBusyAction(): [boolean, (action: () => Promise<void>) => Promise<void>] {
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };
  return [busy, run];
}
