"use client";
import { useEffect } from "react";
import { trackPageProgress } from "@/lib/posthog-client";

/** Seconds with the page on screen, and how far down it was read (%), that are worth knowing. */
export const TIME_MARKS = [3, 10, 30, 60];
export const SCROLL_MARKS = [25, 50, 75, 100];

/**
 * Tells our statistics how long the page was looked at and how far down it
 * was read, each mark once per visit to it. PostHog's own "left the page"
 * event isn't enough: Instagram's browser can close without ever sending it,
 * and that's where the ads bring people from. Draws nothing.
 */
export default function PageProgress({ page }: { page: "landing" }) {
  useEffect(() => {
    let seconds = 0;
    let scrollMarks = SCROLL_MARKS;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      seconds += 1;
      if (TIME_MARKS.includes(seconds)) trackPageProgress(page, "seconds", seconds);
      if (seconds >= TIME_MARKS[TIME_MARKS.length - 1]) clearInterval(timer);
    }, 1000);
    const onScroll = () => {
      const height = document.documentElement.scrollHeight;
      if (!height) return;
      // A pixel of slack: phones report the bottom as a fraction short of it.
      const seen = ((window.scrollY + window.innerHeight + 1) / height) * 100;
      scrollMarks.filter((m) => m <= seen).forEach((m) => trackPageProgress(page, "scroll", m));
      scrollMarks = scrollMarks.filter((m) => m > seen);
      if (!scrollMarks.length) window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearInterval(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [page]);
  return null;
}
