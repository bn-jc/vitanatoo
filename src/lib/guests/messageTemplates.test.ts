import { describe, it, expect } from "vitest";
import {
  resolveTemplateForGuest,
  getTemplateFieldForFilter,
  getTemplateChipInfo,
} from "./messageTemplates";
import type { Guest } from "@/lib/invitations";

const templates = {
  waTemplate: "WA",
  nudgeTemplate: "NUDGE",
  infoTemplate: "INFO",
};

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: "g1",
    name: "Ana",
    status: "PENDING",
    count: 1,
    invitationId: "inv1",
    ...overrides,
  } as Guest;
}

describe("resolveTemplateForGuest", () => {
  it("uses waTemplate for NOT_SENT", () => {
    expect(resolveTemplateForGuest(makeGuest(), "NOT_SENT", templates, [])).toBe("WA");
  });

  it("uses nudgeTemplate for NUDGE", () => {
    expect(resolveTemplateForGuest(makeGuest(), "NUDGE", templates, [])).toBe("NUDGE");
  });

  it("uses infoTemplate for CONFIRMED", () => {
    expect(resolveTemplateForGuest(makeGuest(), "CONFIRMED", templates, [])).toBe("INFO");
  });

  describe("ALL", () => {
    it("uses infoTemplate for a confirmed guest", () => {
      const guest = makeGuest({ status: "CONFIRMED" });
      expect(resolveTemplateForGuest(guest, "ALL", templates, [])).toBe("INFO");
    });

    it("uses nudgeTemplate for a non-confirmed guest already shared with", () => {
      const guest = makeGuest({ status: "PENDING" });
      expect(resolveTemplateForGuest(guest, "ALL", templates, ["g1"])).toBe("NUDGE");
    });

    it("uses waTemplate for a non-confirmed, not-yet-shared guest", () => {
      const guest = makeGuest({ status: "PENDING" });
      expect(resolveTemplateForGuest(guest, "ALL", templates, [])).toBe("WA");
    });
  });
});

describe("getTemplateFieldForFilter", () => {
  it("maps NUDGE to nudgeTemplate", () => {
    expect(getTemplateFieldForFilter("NUDGE")).toBe("nudgeTemplate");
  });

  it("maps CONFIRMED to infoTemplate", () => {
    expect(getTemplateFieldForFilter("CONFIRMED")).toBe("infoTemplate");
  });

  it("maps NOT_SENT and ALL to waTemplate", () => {
    expect(getTemplateFieldForFilter("NOT_SENT")).toBe("waTemplate");
    expect(getTemplateFieldForFilter("ALL")).toBe("waTemplate");
  });
});

describe("getTemplateChipInfo", () => {
  it("labels a NUDGE filter as a reminder", () => {
    expect(getTemplateChipInfo(makeGuest(), "NUDGE", []).label).toContain("Lembrete");
  });

  it("labels a CONFIRMED filter as a confirmed-guest message", () => {
    expect(getTemplateChipInfo(makeGuest(), "CONFIRMED", []).label).toContain("Confirmados");
  });

  it("labels NOT_SENT as the initial invite", () => {
    expect(getTemplateChipInfo(makeGuest(), "NOT_SENT", []).label).toContain("Convite Inicial");
  });

  describe("ALL", () => {
    it("labels a confirmed guest as confirmed", () => {
      const guest = makeGuest({ status: "CONFIRMED" });
      expect(getTemplateChipInfo(guest, "ALL", []).label).toContain("Confirmados");
    });

    it("labels an already-shared, non-confirmed guest as a reminder", () => {
      const guest = makeGuest({ status: "PENDING" });
      expect(getTemplateChipInfo(guest, "ALL", ["g1"]).label).toContain("Lembrete");
    });

    it("labels a not-yet-shared guest as the initial invite", () => {
      const guest = makeGuest({ status: "PENDING" });
      expect(getTemplateChipInfo(guest, "ALL", []).label).toContain("Convite Inicial");
    });
  });
});
