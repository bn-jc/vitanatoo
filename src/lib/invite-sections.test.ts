import { describe, expect, it } from "vitest";
import { nextInviteSection, orderedInviteSections } from "./invite-sections";
import type { Invitation } from "./invitation-model";

describe("invite sections", () => {
  const inv = (over: Partial<Invitation>) => ({ programItems: [], galleryImages: [], ...over }) as Invitation;

  it("orders the shown sections, without the couple's on a birthday", () => {
    expect(orderedInviteSections(inv({ showStory: true, showGuestbook: true }))).toEqual(["hero", "couple-intro", "story", "rsvp", "messages"]);
    expect(orderedInviteSections(inv({ type: "birthday", showRegistry: true, registryStore: "Loja" }))).toEqual(["hero", "rsvp", "registry"]);
  });

  it("puts the gift list before the Felicitações only on invitations with giftsFirst", () => {
    const both = { type: "birthday" as const, showGuestbook: true, showRegistry: true, registryStore: "Loja" };
    expect(orderedInviteSections(inv(both))).toEqual(["hero", "rsvp", "messages", "registry"]);
    expect(orderedInviteSections(inv({ ...both, giftsFirst: true }))).toEqual(["hero", "rsvp", "registry", "messages"]);
  });

  it("leaves out a gift list with nothing in it, but not one still to be revealed", () => {
    const has = (over: Partial<Invitation>) => orderedInviteSections(inv({ showRegistry: true, ...over })).includes("registry");
    expect(has({})).toBe(false);
    expect(has({ registryItems: [{ id: "1", name: " " }], registryAccounts: [{ id: "1", type: "IBAN", bankName: "BCI", accountHolder: "", accountNumber: "" }] })).toBe(false);
    expect(has({ registryItems: [{ id: "1", name: "Bicicleta" }] })).toBe(true);
    expect(has({ registryAccounts: [{ id: "1", type: "MPESA", accountHolder: "Ana", accountNumber: "840000000" }] })).toBe(true);
    expect(has({ registryStore: "Loja" })).toBe(true);
    expect(has({ registryRevealDate: "2999-01-01" })).toBe(true);
    expect(has({ registryRevealDate: "2020-01-01" })).toBe(false);
    expect(has({ showRegistry: false, registryStore: "Loja" })).toBe(false);
  });

  it("finds the next section, none after the last", () => {
    expect(nextInviteSection(["hero", "rsvp"], "hero")).toBe("rsvp");
    expect(nextInviteSection(["hero", "rsvp"], "rsvp")).toBeNull();
    expect(nextInviteSection(["hero", "rsvp"], "gallery")).toBeNull();
  });
});
