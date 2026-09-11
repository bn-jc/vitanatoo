import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * activeQueueLengthRef exists specifically to avoid a stale closure over
 * activeQueueLength inside the setTimeout-chained countdown effect below —
 * do not read activeQueueLength directly in that effect, it would change
 * the effect's dependency array and could restart the countdown whenever
 * the queue length changes reference.
 */
export function useAutoAdvance(
  activeQueueLength: number,
  setQueueIndex: Dispatch<SetStateAction<number>>
) {
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<number | null>(null);
  const activeQueueLengthRef = useRef(0);

  useEffect(() => {
    activeQueueLengthRef.current = activeQueueLength;
  }, [activeQueueLength]);

  useEffect(() => {
    if (autoAdvanceCountdown === null) return;
    if (autoAdvanceCountdown === 0) {
      setQueueIndex((prev) =>
        Math.min(prev + 1, Math.max(0, activeQueueLengthRef.current - 1))
      );
      setAutoAdvanceCountdown(null);
      return;
    }
    const timer = setTimeout(() => {
      setAutoAdvanceCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoAdvanceCountdown]);

  const startAutoAdvance = () => setAutoAdvanceCountdown(3);
  const cancelAutoAdvance = () => setAutoAdvanceCountdown(null);

  return { autoAdvanceCountdown, startAutoAdvance, cancelAutoAdvance };
}
