"use client";
import { useEffect, useRef } from "react";

/** Scrolls shorter than this don't count, so a resting thumb doesn't flicker the buttons. */
const STEP = 12;
/** Near the top the buttons always show. */
const TOP = 120;

/**
 * Marks the element `data-reading` while the guest scrolls down, so the
 * floating buttons at the top can step out of the text's way (invite.css);
 * scrolling back up, or reaching the top, brings them back. Written straight
 * to the element: a scroll never re-renders the invitation.
 */
export function useHideWhileReading<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (!enabled) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > TOP && Math.abs(y - last) < STEP) return;
      ref.current?.toggleAttribute("data-reading", y > TOP && y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);

  return ref;
}
