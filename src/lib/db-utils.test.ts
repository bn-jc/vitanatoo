import { describe, it, expect } from "vitest";
import { toClientInvitation, toDbInvitation } from "./db-utils";

describe("toClientInvitation", () => {
  it("converts Date fields to ISO strings", () => {
    const dbInv = {
      id: "inv1",
      eventDate: new Date("2026-12-25T17:00:00.000Z"),
      seatingRevealDate: new Date("2026-12-01T00:00:00.000Z"),
      rsvpDeadlineDate: new Date("2026-11-01T00:00:00.000Z"),
      paidAt: new Date("2026-01-15T00:00:00.000Z"),
    };
    const client = toClientInvitation(dbInv);
    expect(client.eventDate).toBe("2026-12-25T17:00:00.000Z");
    expect(client.seatingRevealDate).toBe("2026-12-01T00:00:00.000Z");
    expect(client.rsvpDeadlineDate).toBe("2026-11-01T00:00:00.000Z");
    expect(client.paidAt).toBe("2026-01-15T00:00:00.000Z");
  });

  it("leaves Date fields undefined when the DB value is null", () => {
    const client = toClientInvitation({ id: "inv1", rsvpDeadlineDate: null, paidAt: null });
    expect(client.rsvpDeadlineDate).toBeUndefined();
    expect(client.paidAt).toBeUndefined();
  });

  it("parses JSON string fields into arrays, defaulting to [] when absent", () => {
    const client = toClientInvitation({
      id: "inv1",
      galleryImages: JSON.stringify([{ url: "a.jpg", caption: "First dance" }, { url: "b.jpg" }]),
      programItems: null,
      registryItems: undefined,
      registryAccounts: "[]",
    });
    expect(client.galleryImages).toEqual([{ url: "a.jpg", caption: "First dance" }, { url: "b.jpg", caption: undefined }]);
    expect(client.programItems).toEqual([]);
    expect(client.registryItems).toEqual([]);
    expect(client.registryAccounts).toEqual([]);
  });

  it("wraps legacy plain-string galleryImages entries as {url} objects", () => {
    const client = toClientInvitation({
      id: "inv1",
      galleryImages: JSON.stringify(["a.jpg", "b.jpg"]),
    });
    expect(client.galleryImages).toEqual([{ url: "a.jpg", caption: undefined }, { url: "b.jpg", caption: undefined }]);
  });

  it("falls back to the default value on malformed JSON instead of throwing", () => {
    const client = toClientInvitation({ id: "inv1", galleryImages: "{not valid json" });
    expect(client.galleryImages).toEqual([]);
  });

  it("leaves customColors undefined when absent rather than defaulting to an array", () => {
    const client = toClientInvitation({ id: "inv1" });
    expect(client.customColors).toBeUndefined();
  });

  it("passes through unrelated fields unchanged", () => {
    const client = toClientInvitation({ id: "inv1", title: "My Wedding", tier: "tier2" });
    expect(client.title).toBe("My Wedding");
    expect(client.tier).toBe("tier2");
  });
});

describe("toDbInvitation", () => {
  it("serializes array/object fields to JSON strings", () => {
    const programItems = [{ id: "p1", time: "18:00", title: "Ceremony", location: "Church" }];
    const registryItems = [{ id: "r1", name: "Toaster" }];
    const registryAccounts = [{ id: "a1", type: "MPESA" as const, accountHolder: "Ana", accountNumber: "123" }];
    const db = toDbInvitation({
      galleryImages: [{ url: "a.jpg" }],
      programItems,
      registryItems,
      registryAccounts,
      customColors: { primary: "#fff" },
    });
    expect(db.galleryImages).toBe(JSON.stringify([{ url: "a.jpg" }]));
    expect(db.programItems).toBe(JSON.stringify(programItems));
    expect(db.registryItems).toBe(JSON.stringify(registryItems));
    expect(db.registryAccounts).toBe(JSON.stringify(registryAccounts));
    expect(db.customColors).toBe(JSON.stringify({ primary: "#fff" }));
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
    expect(db.eventDate.toISOString()).toBe("2026-12-25T17:00:00.000Z");
  });

  it("converts an explicit null seatingRevealDate to null (not omitted)", () => {
    const db = toDbInvitation({ seatingRevealDate: null as unknown as string });
    expect(db.seatingRevealDate).toBeNull();
  });

  it("strips server/payment-managed fields the client should never write", () => {
    const db = toDbInvitation({
      id: "inv1",
      userId: "user1",
      isPaid: true,
      paidAt: "2026-01-01T00:00:00.000Z",
      tier: "tier3" as const,
      title: "My Wedding",
    });
    expect(db.id).toBeUndefined();
    expect(db.userId).toBeUndefined();
    expect(db.isPaid).toBeUndefined();
    expect(db.paidAt).toBeUndefined();
    expect(db.tier).toBeUndefined();
    expect(db.title).toBe("My Wedding");
  });
});
