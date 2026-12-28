import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { PUT } from "@/app/api/admin/invitations/[id]/plan/route";
import { makeInvitation } from "@/test/fixtures";

const essencial = { id: "p1", name: "Essencial", eventType: null, guestLimit: 150 };
const sabado = { ...makeInvitation({ id: "sab", userId: "u1", title: "Sábado", planId: "p1", extraGuests: 75 }), plan: essencial };
const domingo = makeInvitation({ id: "dom", userId: "u1", title: "Domingo" });
let rows: Record<string, unknown>;
let people: Record<string, number>;

const put = (id: string, body: unknown, secret = "s3cret") =>
  PUT(new Request("http://localhost/api", { method: "PUT", headers: { authorization: `Bearer ${secret}` }, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
const error = async (res: Response) => ({ status: res.status, error: (await res.json()).error as string });

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
  rows = { sab: { ...sabado, extraDates: [] }, dom: { ...domingo, extraDates: [] } };
  people = { sab: 200, dom: 100 };
  prismaMock.invitation.findUnique.mockImplementation((async ({ where }: { where: { id: string } }) => rows[where.id] ?? null) as never);
  prismaMock.plan.findUnique.mockImplementation((async ({ where }: { where: { id: string } }) => (where.id === "p1" ? essencial : null)) as never);
  prismaMock.guest.aggregate.mockImplementation((async ({ where }: { where: { invitationId: string } }) => ({ _sum: { count: people[where.invitationId] } })) as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("PUT /api/admin/invitations/[id]/plan", () => {
  it("is ours only, and needs a plan and a sensible number of people", async () => {
    expect((await put("dom", { planId: "p1" }, "wrong")).status).toBe(401);
    for (const body of [{}, { planId: "" }, { planId: "p1", extraGuests: -1 }, { planId: "p1", extraGuests: "9" }, { planId: "p1", extraGuests: 1.5 }]) {
      expect((await put("dom", body)).status, JSON.stringify(body)).toBe(400);
    }
    expect((await put("nope", { planId: "p1" })).status).toBe(404);
    expect((await put("dom", { planId: "nope" })).status).toBe(404);
  });

  it("gives an event its plan, dated, with the extra people", async () => {
    expect((await put("dom", { planId: "p1", extraGuests: 25 })).status).toBe(200);
    expect(prismaMock.invitation.updateMany).toHaveBeenCalledWith({ where: { id: { in: ["dom"] } }, data: { planId: "p1", extraGuests: 25, planGrantedAt: expect.any(Date), deletionWarnedAt: null } });
  });

  it("refuses one too small for the people already on the list", async () => {
    people.dom = 176;
    const refused = await error(await put("dom", { planId: "p1", extraGuests: 25 }));
    expect(refused.status).toBe(409);
    expect(refused.error).toMatch(/já tem 176 pessoas .* limite de 175/);
    expect(prismaMock.invitation.updateMany).not.toHaveBeenCalled();
  });

  it("makes it another date of the same event, with the main one's plan and people", async () => {
    expect((await put("dom", { extraDateOfId: "sab" })).status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenCalledWith({
      where: { id: "dom" }, data: { planId: "p1", extraGuests: 75, extraDateOfId: "sab", planGrantedAt: expect.any(Date), deletionWarnedAt: null },
    });
  });

  it("refuses another couple, another account, a chain of dates, a main one with no plan, and too many people", async () => {
    const refusedWith = async (main: object, own: object, message: RegExp) => {
      rows = { sab: { ...sabado, extraDates: [], ...main }, dom: { ...domingo, extraDates: [], ...own } };
      expect((await error(await put("dom", { extraDateOfId: "sab" }))).error).toMatch(message);
    };
    await refusedWith({ brideName: "Marta" }, {}, /mesmo evento/);
    await refusedWith({ type: "birthday" }, {}, /mesmo evento/);
    await refusedWith({ brideName: "", groomName: "" }, { brideName: "", groomName: "" }, /mesmo evento/);
    await refusedWith({ userId: "u2" }, {}, /não está nesta conta/);
    await refusedWith({ extraDateOfId: "x" }, {}, /convite principal/);
    await refusedWith({}, { extraDates: [{ id: "x" }] }, /é o principal/);
    await refusedWith({ plan: null }, {}, /primeiro um plano/);
    people.dom = 226;
    await refusedWith({}, {}, /226 pessoas/);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("changes, and takes away, the plan of all the event's dates", async () => {
    // One its owner added but hasn't paid for isn't given anything.
    const paid = { ...domingo, planId: "p1", extraDateOfId: "sab" };
    rows.sab = { ...sabado, extraDates: [paid, { ...paid, id: "por-pagar", planId: null }] };
    expect((await put("sab", { planId: "p1", extraGuests: 100 })).status).toBe(200);
    expect(prismaMock.invitation.updateMany).toHaveBeenLastCalledWith({ where: { id: { in: ["sab", "dom"] } }, data: { planId: "p1", extraGuests: 100 } });
    people.dom = 251;
    expect((await error(await put("sab", { planId: "p1", extraGuests: 100 }))).error).toMatch(/^Na outra data, "Domingo"/);
    expect((await put("sab", { planId: null })).status).toBe(200);
    expect(prismaMock.invitation.updateMany).toHaveBeenLastCalledWith({ where: { id: { in: ["sab", "dom"] } }, data: { planId: null, planGrantedAt: null, extraGuests: 0, extraDateOfId: null } });
  });
});
