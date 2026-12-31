/** Whether this person asked their device for less motion. */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How to take someone to another part of the page: gliding, or straight there when they asked for less motion. */
export const scrollBehaviour = (): ScrollBehavior => (prefersReducedMotion() ? "auto" : "smooth");
