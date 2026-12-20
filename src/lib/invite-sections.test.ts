import { describe, expect, it } from "vitest";
import { nextInviteSection, orderedInviteSections } from "./invite-sections";
import type { Invitation } from "./invitation-model";

describe("invite sections", () => {
  const inv = (over: Partial<Invitation>) => ({ programItems: [], galleryImages: [], ...over }) as Invitation;

  it("orders the shown sections, without the couple's on a birthday", () => {
    expect(orderedInviteSections(inv({ showStory: true, showGuestbook: true }))).toEqual(["hero", "couple-intro", "story", "rsvp", "messages"]);
    expect(orderedInviteSections(inv({ type: "birthday", showRegistry: true }))).toEqual(["hero", "rsvp", "registry"]);
  });

  it("finds the next section, none after the last", () => {
    expect(nextInviteSection(["hero", "rsvp"], "hero")).toBe("rsvp");
    expect(nextInviteSection(["hero", "rsvp"], "rsvp")).toBeNull();
    expect(nextInviteSection(["hero", "rsvp"], "gallery")).toBeNull();
  });
});
