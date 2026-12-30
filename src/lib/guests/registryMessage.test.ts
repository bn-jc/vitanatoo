import { describe, it, expect } from "vitest";
import type { Guest, Invitation } from "@/lib/invitations";
import { getRegistrySendState, showsRegistryCard } from "./registryMessage";

const inv = (overrides: Partial<Invitation> = {}) =>
  ({ registryStore: "CASA DAS LOIÇAS", showRegistry: true, ...overrides }) as Invitation;

const guest = (overrides: Partial<Guest>) => ({ id: "g", name: "G", phone: "841000000", status: "PENDING", ...overrides }) as Guest;

const GUESTS = [
  guest({ id: "confirmed", status: "CONFIRMED" }),
  guest({ id: "reached", lastMessageStatus: "SENT" }),
  guest({ id: "never-reached" }),
  guest({ id: "declined", status: "DECLINED", lastMessageStatus: "SENT" }),
  guest({ id: "no-phone", status: "CONFIRMED", phone: undefined }),
  guest({ id: "already-sent", status: "CONFIRMED", registryNotifiedAt: "2026-11-09T19:00:00Z" }),
];

describe("getRegistrySendState", () => {
  it("says what's missing before it can go", () => {
    expect(getRegistrySendState(inv({ registryStore: "  " }), GUESTS)).toEqual({ kind: "no-store" });
    expect(getRegistrySendState(inv({ showRegistry: false }), GUESTS)).toEqual({ kind: "off" });
    expect(getRegistrySendState(inv({ registryRevealDate: "2026-11-20T00:00:00.000Z" }), GUESTS, new Date("2026-11-10T12:00:00Z")))
      .toEqual({ kind: "not-revealed", date: "2026-11-20T00:00:00.000Z" });
  });

  it("is ready for those who confirmed or were reached and haven't had it, counting who has and who's waiting for the invitation", () => {
    const state = getRegistrySendState(inv(), GUESTS);
    expect(state.kind).toBe("ready");
    if (state.kind !== "ready") return;
    expect(state.pending.map((g) => g.id)).toEqual(["confirmed", "reached"]);
    expect(state.sent).toBe(1);
    expect(state.waiting).toBe(1);
  });
});

describe("showsRegistryCard", () => {
  it("only for couples with a gift list", () => {
    expect(showsRegistryCard(inv())).toBe(true);
    expect(showsRegistryCard(inv({ showRegistry: false }))).toBe(true);
    expect(showsRegistryCard(inv({ showRegistry: false, registryStore: "" }))).toBe(false);
    expect(showsRegistryCard(inv({ type: "birthday" }))).toBe(false);
  });
});
