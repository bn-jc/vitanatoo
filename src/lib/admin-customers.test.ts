import { describe, it, expect } from "vitest";
import { hasPlanAfterMove, invitationsLine, planLabel, matchesFilter, matchesSearch, welcomeMessage, type AdminCustomer, type AdminInvitation } from "./admin-customers";
import type { PlanInfo } from "./plans";

const invitation = (status: string, title = "Casamento Sábado") => ({ status, title, brideName: "Ana", groomName: "Rui" }) as AdminInvitation;
const luisa: AdminCustomer = {
  id: "u1", handle: "luisa-c", name: "Luísa Chambule", phone: "841002222", extraPhones: ["862223333"], isAdmin: false,
  email: "luisa@example.com", createdAt: "", planId: null, planGrantedAt: null, invitations: [invitation("DRAFT")],
};

describe("matchesSearch", () => {
  it("finds by name without accents, address, email, invitation and any of the numbers, however written", () => {
    for (const q of ["", "luisa", "chambule LUÍSA", "luisa-c", "@example", "sabado", "84 100", "+258 86 222 3333", "2222"]) {
      expect(matchesSearch(luisa, q), q).toBe(true);
    }
    for (const q of ["marta", "luisa marta", "85 999"]) expect(matchesSearch(luisa, q), q).toBe(false);
  });
});

describe("matchesFilter", () => {
  const TODAY = "2026-12-28";
  it("lists who added another day that's still to come and has no plan", () => {
    const day = { ...invitation("DRAFT"), extraDateOfId: "main", planId: null, eventDate: "2027-01-02T00:00:00.000Z" };
    const has = (over: Partial<AdminInvitation>) => matchesFilter({ ...luisa, invitations: [{ ...day, ...over }] }, "unpaid-day", TODAY);
    expect([has({}), has({ eventDate: null }), has({ planId: "p" }), has({ extraDateOfId: null }), has({ eventDate: "2026-12-01T00:00:00.000Z" })]).toEqual([true, true, false, false, false]);
  });

  it("lists who has no plan, leaving our own accounts out", () => {
    expect(matchesFilter(luisa, "no-plan", TODAY)).toBe(true);
    expect(matchesFilter({ ...luisa, planId: "p" }, "no-plan", TODAY)).toBe(false);
    expect(matchesFilter({ ...luisa, invitations: [{ ...invitation("DRAFT"), planId: "p" }] }, "no-plan", TODAY)).toBe(false);
    expect(matchesFilter({ ...luisa, isAdmin: true }, "no-plan", TODAY)).toBe(false);
  });

  it("lists who has invitations but none published", () => {
    expect(matchesFilter(luisa, "unpublished", TODAY)).toBe(true);
    expect(matchesFilter({ ...luisa, invitations: [invitation("DRAFT"), invitation("PUBLISHED")] }, "unpublished", TODAY)).toBe(false);
    expect(matchesFilter({ ...luisa, invitations: [] }, "unpublished", TODAY)).toBe(false);
  });
});

it("names the plans of a customer's invitations, or the account's own", () => {
  const plans = [{ id: "a", name: "Essencial" }, { id: "b", name: "Pequeno" }];
  const has = (planId: string | null) => ({ ...invitation("DRAFT"), planId });
  expect(planLabel(luisa, plans)).toBe("Grátis");
  expect(planLabel({ ...luisa, planId: "a" }, plans)).toBe("Essencial");
  expect(planLabel({ ...luisa, planId: "a", invitations: [has("b"), has("a"), has("b"), has(null)] }, plans)).toBe("Pequeno, Essencial");
  expect(planLabel({ ...luisa, planId: "a" }, null)).toBe("Com plano");
});

it("knows whether an invitation still has a plan in another account", () => {
  const plans = [{ id: "paid", price: 1000 }, { id: "free", price: 0, eventType: null, invitationLimit: 1, guestLimit: null }] as PlanInfo[];
  const inv = { ...invitation("DRAFT"), people: 10 };
  expect(hasPlanAfterMove(luisa, plans, { ...inv, planId: "paid" })).toBe(true);
  expect(hasPlanAfterMove(luisa, plans, { ...inv, planId: "free" })).toBe(false);
  expect(hasPlanAfterMove({ ...luisa, planId: "free" }, plans, inv)).toBe(true);
  expect(hasPlanAfterMove({ ...luisa, planId: "free", invitations: [{ ...inv, planId: "free" }] }, plans, inv)).toBe(false);
});

it("sums up a customer's invitations", () => {
  expect(invitationsLine([])).toBe("Sem convites");
  expect(invitationsLine([invitation("PUBLISHED"), invitation("DRAFT"), invitation("DRAFT")])).toBe("1 publicado, 2 rascunhos");
});

it("writes the handover message with every number that logs in", () => {
  expect(welcomeMessage({ ...luisa, extraPhones: [] }, "https://x.test")).toContain("Olá Luísa! A sua conta no Vitana.rsvp está pronta.\n\nEntre em https://x.test/login com o número 84 100 2222.");
  const both = welcomeMessage(luisa, "https://x.test");
  expect(both).toContain("84 100 2222 ou 86 222 3333");
  expect(both).toContain("https://x.test/luisa-c/");
});
