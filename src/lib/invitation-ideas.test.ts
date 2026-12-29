import { describe, expect, it } from "vitest";
import { invitationIdeas, essentialIdeas, suggestedIdeas } from "./invitation-ideas";
import { newInvitation, type InvitationDetails } from "./new-invitation";
import { newInvitationDefaults, type Guest, type Invitation } from "./invitations";

const details: InvitationDetails = { type: "wedding", brideName: "Ana", groomName: "Rui", honoreeName: "Ayla", honoreePronoun: "ela", honoreeAge: "5", eventDate: "2030-05-01" };
const fresh = (d: Partial<InvitationDetails>, template: string, extra: Partial<Invitation> = {}) => {
  const data = newInvitation({ ...details, ...d }, template);
  return { ...newInvitationDefaults(data), ...data, id: "inv1", ...extra } as Invitation;
};
const guest = (g: Partial<Guest> = {}) => ({ id: "g1", invitationId: "inv1", name: "Ana", count: 1, status: "PENDING", ...g }) as Guest;
const before = new Date("2030-01-01T10:00:00Z");
const ids = (inv: Invitation, guests: Guest[] = [], dismissed: string[] = [], mode: "platform" | "couple" = "couple", now = before) =>
  suggestedIdeas(invitationIdeas(inv, guests, mode, now), dismissed).map((i) => i.id);

describe("suggestedIdeas", () => {
  it("starts with what suits the event", () => {
    const photo = { splashImage: "https://x/a.jpg" };
    expect(ids(fresh({}, "marfim", photo)).slice(0, 5)).toEqual(["parents", "couple-photos", "music", "opening", "story"]);
    expect(ids(fresh({ type: "birthday" }, "livro-de-historias", photo)).slice(0, 3)).toEqual(["balloons", "hosts", "gallery"]);
  });

  it("counts neither a template's drawing nor its ready-made story as the owner's", () => {
    expect(ids(fresh({ type: "birthday" }, "livro-de-historias"))[0]).toBe("cover-photo");
    const story = (inv: Invitation) => invitationIdeas(inv, [], "couple", before).find((i) => i.id === "story")!.on;
    expect(story(fresh({}, "album", { showStory: true }))).toBe(false);
    expect(story(fresh({}, "album", { showStory: true, storyContent: "Foi na escola." }))).toBe(true);
  });

  it("recommends a wedding's photos, parents and story together until they're all there", () => {
    const essentials = (inv: Invitation, now = before) => essentialIdeas(inv, invitationIdeas(inv, [], "couple", now));
    const inv = fresh({}, "marfim");
    expect(essentials(inv).map((i) => [i.id, i.on])).toEqual([["cover-photo", false], ["parents", false], ["couple-photos", false], ["story", false]]);
    const own = { ...inv, splashImage: "https://x/a.jpg", brideImage: "https://x/b.jpg", groomImage: "https://x/c.jpg", showStory: true, storyContent: "Foi na escola." };
    expect(essentials(own).map((i) => i.on)).toEqual([true, false, true, true]);
    expect(essentials({ ...own, brideMother: "Luísa" })).toEqual([]);
    expect(essentials(inv, new Date("2030-05-03T10:00:00Z"))).toEqual([]);
  });

  it("recommends a birthday's photos, who invites and balloons, in its own words", () => {
    const essentials = (inv: Invitation, now = before) => essentialIdeas(inv, invitationIdeas(inv, [], "couple", now));
    const inv = fresh({ type: "birthday" }, "livro-de-historias");
    expect(essentials(inv).map((i) => [i.id, i.on])).toEqual([["cover-photo", false], ["hosts", false], ["gallery", false], ["balloons", false]]);
    // Nobody else to name when they invite to their own birthday.
    expect(essentials({ ...inv, honoreeRelation: "proprio" }).find((i) => i.id === "hosts")!.on).toBe(true);
    const own = { ...inv, splashImage: "https://x/a.jpg", hostsLine: "Os pais da Ayla", showGallery: true, galleryImages: [{ url: "https://x/b.jpg" }], specialEffect: "balloons" as const };
    expect(essentials(own)).toEqual([]);
    expect(essentials(inv, new Date("2030-05-03T10:00:00Z"))).toEqual([]);
  });

  it("brings up companions once someone is invited with others, and drops what's on or put aside", () => {
    const inv = fresh({}, "onyx", { askCompanionNames: false, askAttendingCount: false });
    const guests = [guest({ count: 3 })];
    expect(ids(inv, guests).slice(0, 2)).toEqual(["companion-names", "attending-count"]);
    expect(ids({ ...inv, askCompanionNames: true }, guests)[0]).toBe("attending-count");
    expect(ids(inv, guests, ["companion-names"])[0]).toBe("attending-count");
  });

  it("offers tables once enough people confirmed, marked as paid on the free plan, and at most one paid thing", () => {
    const inv = fresh({}, "onyx", { showSeating: false });
    const guests = [guest({ count: 12, status: "CONFIRMED" }), guest({ id: "g2", lastMessageStatus: "SENT" })];
    expect(ids(inv, guests, ["companion-names", "attending-count"])).toContain("tables");
    const free = suggestedIdeas(invitationIdeas(inv, guests, "platform", before), []);
    expect(free.filter((i) => i.locked)).toHaveLength(1);
    expect(invitationIdeas(inv, guests, "couple", before).some((i) => i.locked)).toBe(false);
  });

  it("says how the template opens it and that it can change, until they choose for themselves", () => {
    const doors = fresh({}, "portas-do-jardim");
    expect(invitationIdeas(doors, [], "couple", before).find((i) => i.id === "opening")!.text).toContain("duas portas");
    expect(ids(doors)).toContain("opening");
    expect(ids({ ...doors, splashStyle: "seal" })).not.toContain("opening");
    expect(ids({ ...doors, rsvpDeadlineDate: "2030-04-01" })).not.toContain("deadline");
    const party = fresh({ type: "birthday" }, "festa");
    expect(ids(party)).toContain("deadline");
    // As the server sends them back: whole timestamps, not just the day.
    expect(ids({ ...party, eventDate: `${party.eventDate}T00:00:00.000Z`, rsvpDeadlineDate: `${party.rsvpDeadlineDate?.slice(0, 10)}T00:00:00.000Z` })).toContain("deadline");
  });

  it("suggests only what's for after the party once it's over", () => {
    expect(ids(fresh({}, "onyx"), [guest({ status: "CONFIRMED" })], [], "couple", new Date("2030-05-03T10:00:00Z"))).toEqual(["thank-you", "keepsake"]);
  });

  it("never turns on in one tap something that sends guests a message", () => {
    const sends = invitationIdeas(fresh({}, "onyx"), [], "couple", before).filter((i) => ["rsvp-reply", "rsvp-reminder", "thank-you", "whatsapp"].includes(i.id));
    expect(sends).toHaveLength(4);
    for (const idea of sends) expect(idea.turnOn).toBeUndefined();
  });
});
