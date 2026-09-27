import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during server rendering and hydration, true after — for UI that
 * can only exist in the browser (portals, localStorage, random layouts).
 * Unlike a mount effect that sets state, this adds no extra render and
 * is already true for components mounted after hydration.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
