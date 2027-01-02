import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newInvitation, type InvitationDetails } from "./new-invitation";
import { isRsvpDeadlinePassed } from "./rsvp-deadline";

const wedding = (eventDate: string): InvitationDetails => ({ type: "wedding", brideName: "Sofia", groomName: "Marco", honoreeName: "", honoreePronoun: null, honoreeAge: "", eventDate });

describe("a new wedding's deadline to answer", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2027-03-10T10:00:00Z")); });
  afterEach(() => { vi.useRealTimers(); });

  it("is the usual one, a week before, when there's time", () => {
    expect(newInvitation(wedding("2027-08-14"), "marfim").rsvpDeadlineDate).toBeUndefined();
  });

  it("is the day before when the wedding is days away, so it doesn't open closed", () => {
    const inv = newInvitation(wedding("2027-03-14"), "marfim");
    expect(inv.rsvpDeadlineDate).toBe("2027-03-13");
    expect(isRsvpDeadlinePassed(inv)).toBe(false);
    expect(isRsvpDeadlinePassed(newInvitation(wedding("2027-03-10"), "marfim"))).toBe(false);
  });
});
