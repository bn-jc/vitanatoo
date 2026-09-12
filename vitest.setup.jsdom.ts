import "@testing-library/jest-dom/vitest";
import React from "react";
import { vi, afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// framer-motion's real animation/scroll machinery isn't meaningfully testable
// under jsdom (no real layout/scroll) and is expensive to render. Replace
// motion.* with passthrough elements so component tests assert on actual
// content/props instead of fighting animation internals — no test in this
// codebase is testing framer-motion's own behavior, only using it as a wrapper.
vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>();

  const passthrough = (tag: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    function MotionPassthrough({ children, ...props }: any) {
      /* eslint-disable @typescript-eslint/no-unused-vars -- destructured only to exclude framer-only props via ...rest */
      const {
        initial, animate, exit, transition, whileInView, whileHover, whileTap,
        whileFocus, whileDrag, variants, layout, layoutId, drag, dragConstraints,
        ...rest
      } = props;
      /* eslint-enable @typescript-eslint/no-unused-vars */
      return React.createElement(tag, rest, children);
    }
    MotionPassthrough.displayName = `motion.${tag}`;
    return MotionPassthrough;
  };

  return {
    ...actual,
    motion: new Proxy({}, { get: (_target, tag: string) => passthrough(tag) }),
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => children,
    useScroll: () => ({ scrollYProgress: { get: () => 0, on: () => () => {} } }),
    useTransform: () => 0,
  };
});
