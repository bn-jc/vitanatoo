import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import type { Invitation as PrismaInvitation } from "@prisma/client";
import { INVITATION_RELATIONS, toClientInvitation, toDbInvitation, toPublicGuest, hideOwnerOnlyFields, SERVER_SET_FIELDS } from "./db-utils";
import type { Invitation } from "@/lib/invitations";
import { makeGuest } from "@/test/fixtures";

/** Test fixtures only ever need to set the handful of fields a given test
 * exercises, not a full Prisma row - cast once here rather than at every call. */
function dbRow(partial: Record<string, unknown>): PrismaInvitation {
  return partial as unknown as PrismaInvitation;
}

describe("toClientInvitation", () => {
  it("converts Date fields to ISO strings", () => {
    const dbInv = dbRow({
      id: "inv1",
      eventDate: new Date("2026-12-25T17:00:00.000Z"),
      seatingRevealDate: new Date("2026-12-01T00:00:00.000Z"),
      rsvpDeadlineDate: new Date("2026-11-01T00:00:00.000Z"),
    });
    const client = toClientInvitation(dbInv);
    expect(client.eventDate).toBe("2026-12-25T17:00:00.000Z");
    expect(client.seatingRevealDate).toBe("2026-12-01T00:00:00.000Z");
    expect(client.rsvpDeadlineDate).toBe("2026-11-01T00:00:00.000Z");
  });

  it("leaves Date fields undefined when the DB value is null", () => {
    const client = toClientInvitation(dbRow({ id: "inv1", rsvpDeadlineDate: null }));
    expect(client.rsvpDeadlineDate).toBeUndefined();
  });

  it("parses JSON string fields into arrays, defaulting to [] when absent", () => {
    const client = toClientInvitation(dbRow({
      id: "inv1",
      galleryImages: JSON.stringify([{ url: "a.jpg", caption: "First dance" }, { url: "b.jpg" }]),
      programItems: null,
      registryItems: undefined,
      registryAccounts: "[]",
      lyrics: JSON.stringify([{ time: 0, pt: "Olá", en: "Hello" }]),
    }));
    expect(client.galleryImages).toEqual([{ url: "a.jpg", caption: "First dance" }, { url: "b.jpg", caption: undefined }]);
    expect(client.programItems).toEqual([]);
    expect(client.registryItems).toEqual([]);
    expect(client.registryAccounts).toEqual([]);
    expect(client.lyrics).toEqual([{ time: 0, pt: "Olá", en: "Hello" }]);
  });

  it("defaults lyrics to [] when absent", () => {
    const client = toClientInvitation(dbRow({ id: "inv1" }));
    expect(client.lyrics).toEqual([]);
  });

  it("wraps legacy plain-string galleryImages entries as {url} objects", () => {
    const client = toClientInvitation(dbRow({
      id: "inv1",
      galleryImages: JSON.stringify(["a.jpg", "b.jpg"]),
    }));
    expect(client.galleryImages).toEqual([{ url: "a.jpg", caption: undefined }, { url: "b.jpg", caption: undefined }]);
  });

  it("keeps a gallery photo's valid focus point and drops an invalid one", () => {
    const client = toClientInvitation(dbRow({
      id: "inv1",
      galleryImages: JSON.stringify([{ url: "a.jpg", focus: "40% 10%" }, { url: "b.jpg", focus: "50%; color: red" }]),
    }));
    expect(client.galleryImages).toEqual([{ url: "a.jpg", caption: undefined, focus: "40% 10%" }, { url: "b.jpg", caption: undefined }]);
  });

  it("falls back to the default value on malformed JSON instead of throwing", () => {
    const client = toClientInvitation(dbRow({ id: "inv1", galleryImages: "{not valid json" }));
    expect(client.galleryImages).toEqual([]);
  });

  it("leaves customColors undefined when absent rather than defaulting to an array", () => {
    const client = toClientInvitation(dbRow({ id: "inv1" }));
    expect(client.customColors).toBeUndefined();
  });

  it("passes through unrelated fields unchanged", () => {
    const client = toClientInvitation(dbRow({ id: "inv1", title: "My Wedding" }));
    expect(client.title).toBe("My Wedding");
  });
});

describe("toDbInvitation", () => {
  it("serializes array/object fields to JSON strings", () => {
    const programItems = [{ id: "p1", time: "18:00", title: "Ceremony", location: "Church" }];
    const registryItems = [{ id: "r1", name: "Toaster" }];
    const registryAccounts = [{ id: "a1", type: "MPESA" as const, accountHolder: "Ana", accountNumber: "123" }];
    const lyrics = [{ time: 12.5, pt: "Olá", en: "Hello" }];
    const db = toDbInvitation({
      galleryImages: [{ url: "a.jpg" }],
      programItems,
      registryItems,
      registryAccounts,
      customColors: { primary: "#fff" },
      lyrics,
    });
    expect(db.galleryImages).toBe(JSON.stringify([{ url: "a.jpg" }]));
    expect(db.programItems).toBe(JSON.stringify(programItems));
    expect(db.registryItems).toBe(JSON.stringify(registryItems));
    expect(db.registryAccounts).toBe(JSON.stringify(registryAccounts));
    expect(db.customColors).toBe(JSON.stringify({ primary: "#fff" }));
    expect(db.lyrics).toBe(JSON.stringify(lyrics));
  });

  it("persists an explicit empty array rather than dropping the field", () => {
    const db = toDbInvitation({ galleryImages: [] });
    expect(db.galleryImages).toBe("[]");
  });

  it("omits array fields that were not provided at all", () => {
    const db = toDbInvitation({ title: "x" });
    expect(db.galleryImages).toBeUndefined();
  });

  it("converts date-like string fields to Date objects", () => {
    const db = toDbInvitation({ eventDate: "2026-12-25T17:00:00.000Z" });
    expect(db.eventDate).toBeInstanceOf(Date);
    expect((db.eventDate as Date).toISOString()).toBe("2026-12-25T17:00:00.000Z");
  });

  it("converts an explicit null seatingRevealDate to null (not omitted)", () => {
    const db = toDbInvitation({ seatingRevealDate: null as unknown as string });
    expect(db.seatingRevealDate).toBeNull();
  });

  it("strips server-managed fields the client should never write", () => {
    const db = toDbInvitation({
      id: "inv1",
      userId: "user1",
      title: "My Wedding",
    });
    expect(db.id).toBeUndefined();
    expect(db.userId).toBeUndefined();
    expect(db.title).toBe("My Wedding");
  });
});

describe("toPublicGuest", () => {
  it("keeps only what the guest's own invite shows back to them", () => {
    const guest = makeGuest({ name: "Ana e João", count: 3, status: "CONFIRMED", tableId: "t1", message: "Olá!", companionNames: '["Rui"]' });
    expect(toPublicGuest(guest)).toEqual({
      id: guest.id,
      invitationId: guest.invitationId,
      name: "Ana e João",
      status: "CONFIRMED",
      count: 3,
      createdAt: "2026-01-01T00:00:00.000Z",
      tableId: "t1",
      message: "Olá!",
      companionNames: '["Rui"]',
      attendingCount: null,
    });
  });

  it("never exposes the phone number, slug or message history", () => {
    const pub = toPublicGuest(makeGuest({ rsvpReminderNotifiedAt: new Date() })) as unknown as Record<string, unknown>;
    for (const key of ["phone", "slug", "groupId", "openedCount", "rsvpReminderNotifiedAt", "thankYouNotifiedAt", "respondedAt"]) {
      expect(pub).not.toHaveProperty(key);
    }
  });
});

describe("hideOwnerOnlyFields", () => {
  const inv = { title: "x", previewCode: "yeuejhjs" } as unknown as Invitation;

  it("hides the preview code from guests", () => {
    const hidden = hideOwnerOnlyFields(inv, false);
    expect(hidden.previewCode).toBeNull();
    expect(hidden.title).toBe("x");
  });

  it("hides the plan it has from guests", () => {
    const hidden = hideOwnerOnlyFields({ ...inv, planId: "p1", planGrantedAt: "2026-12-28", extraGuests: 25, extraDateOfId: "x", oldTerms: true, publishedAt: "2026-12-28", deletionWarnedAt: null }, false);
    for (const key of SERVER_SET_FIELDS) expect(hidden).not.toHaveProperty(key);
  });

  it("leaves the owner's invitation untouched", () => {
    expect(hideOwnerOnlyFields(inv, true)).toBe(inv);
  });
});

describe("toDbInvitation and previewCode", () => {
  it("never takes the preview code from a request body", () => {
    expect(toDbInvitation({ title: "x", previewCode: "aaaaaaaa" })).not.toHaveProperty("previewCode");
  });
});

describe("INVITATION_RELATIONS", () => {
  it("names every relation, so none can be written through a request", () => {
    const schema = readFileSync("prisma/schema.prisma", "utf8");
    const models = new Set([...schema.matchAll(/^model (\w+)/gm)].map((m) => m[1]));
    const fields = schema.match(/^model Invitation \{([\s\S]*?)^\}/m)![1].matchAll(/^\s+(\w+)\s+(\w+)/gm);
    expect([...INVITATION_RELATIONS].sort()).toEqual([...fields].filter((m) => models.has(m[2])).map((m) => m[1]).sort());
  });
});
