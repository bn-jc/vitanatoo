// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readChosenPlan, saveChosenPlan, startWithPlanPath } from "./chosen-plan";

describe("chosen plan", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it("remembers the plan for 30 days, and choosing Grátis forgets it", () => {
    vi.useFakeTimers();
    expect(readChosenPlan()).toBeNull();
    saveChosenPlan("Essencial");
    expect(readChosenPlan()).toBe("Essencial");
    vi.advanceTimersByTime(31 * 24 * 60 * 60 * 1000);
    expect(readChosenPlan()).toBeNull();
    saveChosenPlan("Essencial");
    saveChosenPlan(null);
    expect(readChosenPlan()).toBeNull();
  });

  it("ignores anything else found there", () => {
    localStorage.setItem("vitana.chosenPlan", "{nope");
    expect(readChosenPlan()).toBeNull();
  });

  it("builds the link to start with it", () => {
    expect(startWithPlanPath("Casamento Essencial")).toBe("/criar-convite?plano=Casamento%20Essencial");
  });
});
