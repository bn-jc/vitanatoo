import { useRef, type Dispatch, type SetStateAction } from "react";
import type { TouchEvent } from "react";

/**
 * queueIndex/queueLength are read fresh from the arguments on every render
 * (not captured once) — the returned handlers must not be memoized with an
 * incomplete dependency array, or swipes would act on a stale index.
 */
export function useSwipeNavigation(
  queueIndex: number,
  queueLength: number,
  setQueueIndex: Dispatch<SetStateAction<number>>
) {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;

    const diffX = e.changedTouches[0].clientX - touchStartX.current;
    const diffY = e.changedTouches[0].clientY - touchStartY.current;

    if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) {
        if (queueIndex > 0) {
          setQueueIndex((prev) => prev - 1);
        }
      } else {
        if (queueIndex < queueLength - 1) {
          setQueueIndex((prev) => prev + 1);
        }
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  return { handleTouchStart, handleTouchEnd };
}
