import { expect, it } from "vitest";
import { HOLD, ideaForNow, REST_MAX, REST_MIN, SITTING, type IdeaTiming } from "./idea-timing";
import type { Idea } from "./invitation-ideas";

const idea = (id: string, priority: number) => ({ id, priority, on: false, locked: false }) as Idea;
const ideas = [idea("music", 50), idea("story", 48), idea("registry", 46), idea("gallery", 42)];
const start: IdeaTiming = { seen: {}, putAside: [] };

it("keeps one idea for the sitting, then rests for a random few days", () => {
  const first = ideaForNow(start, ideas, 0, () => 0);
  expect(first.idea?.id).toBe("music");
  expect(ideaForNow(first.timing, ideas, SITTING - 1).idea?.id).toBe("music");
  expect(ideaForNow(first.timing, ideas, SITTING + 1).idea).toBeNull();
  expect(first.timing.next).toBe(SITTING + REST_MIN);
  expect(ideaForNow(start, ideas, 0, () => 0.999).timing.next).toBeGreaterThan(SITTING + REST_MAX * 0.99);
});

it("brings another one next time, not the same", () => {
  const first = ideaForNow(start, ideas, 0, () => 0);
  expect(ideaForNow(first.timing, ideas, SITTING + REST_MAX, () => 0).idea?.id).toBe("story");
});

it("doesn't replace one just turned on or put aside until the rest is over", () => {
  const first = ideaForNow(start, ideas, 0, () => 0);
  expect(ideaForNow({ ...first.timing, putAside: ["music"] }, ideas, 1).idea).toBeNull();
  expect(ideaForNow(first.timing, ideas.slice(1), 1).idea).toBeNull();
});

it("leaves out what they were just told of, for a few days", () => {
  const held = { ...start, held: ["music"], heldUntil: HOLD };
  expect(ideaForNow(held, ideas, 0, () => 0).idea?.id).toBe("story");
  expect(ideaForNow(held, ideas, HOLD, () => 0).idea?.id).toBe("music");
});

it("shows nothing, and starts no rest, with nothing to suggest", () => {
  expect(ideaForNow(start, [], 0)).toEqual({ idea: null, timing: start });
});
