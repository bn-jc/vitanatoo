import { useCallback, useSyncExternalStore } from "react";

/** The width where the dashboard's lists turn from a table into cards. */
export const PHONE_WIDTH = "(max-width: 768px)";

/**
 * Whether the screen matches a media query, following it as it changes, so a
 * page draws only the version it shows instead of both with one hidden. False
 * on the server.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    const list = window.matchMedia?.(query);
    list?.addEventListener("change", onChange);
    return () => list?.removeEventListener("change", onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => !!window.matchMedia?.(query).matches, () => false);
}
