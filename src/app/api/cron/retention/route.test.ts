import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/storage", async (orig) => ({ ...(await orig<object>()), deleteInvitationAssets: vi.fn() }));

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));

import { sendEmail } from "@/lib/email";
import { makeRequest } from "@/test/apiTestUtils";
import { deleteInvitationAssets } from "@/lib/storage";
import { RETENTION_STARTED_KEY } from "@/lib/retention-server";
import { POST } from "./route";

const deleteAssetsMock = vi.mocked(deleteInvitationAssets);

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return POST(makeRequest("http://localhost/api/cron/retention", { method: "POST", headers }));
}

const now = new Date("2028-04-10T03:00:00Z");
const warned = new Date("2028-04-07T03:05:00Z");

/** From before the free plan, and its owner warned, unless told otherwise. */
function invitation(id: string, eventDate: string, overrides: object = {}) {
  return { id, userId: "owner1", title: "Sábado", eventDate: new Date(eventDate), planId: null, oldTerms: true, deletionWarnedAt: warned, user: { email: "ana@exemplo.com", name: "Ana" }, ...overrides } as never;
}

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  process.env.CRON_SECRET = "test-secret";
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.mocked(sendEmail).mockReset().mockResolvedValue(true);
  deleteAssetsMock.mockReset().mockResolvedValue(undefined);
  prismaMock.platformConfig.findUnique.mockResolvedValue({ id: "c1", key: RETENTION_STARTED_KEY, value: "2027-01-01T00:00:00.000Z" });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  delete process.env.CRON_SECRET;
});

describe("POST /api/cron/retention", () => {
  it("returns 401 without the correct bearer secret", async () => {
    const res = await callRoute({ authorization: "Bearer wrong" });
    expect(res.status).toBe(401);
    expect(prismaMock.invitation.delete).not.toHaveBeenCalled();
  });

  it("does nothing off the shared app", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    const res = await callRoute();
    expect(await res.json()).toEqual({ skipped: true, warned: 0, deleted: 0, failed: 0 });
    expect(prismaMock.invitation.findMany).not.toHaveBeenCalled();
  });

  it("deletes, files first, the invitations whose six months are over, and keeps the rest", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation("due", "2027-10-09T00:00:00Z"), // deletes on 9 April 2028
      invitation("not-yet", "2027-10-12T00:00:00Z"), // within the query's slack, deletes on 12 April
    ]);
    prismaMock.invitation.delete.mockResolvedValue({} as never);

    const res = await callRoute();
    expect(await res.json()).toEqual({ warned: 0, deleted: 1, failed: 0 });
    expect(deleteAssetsMock).toHaveBeenCalledTimes(1);
    expect(deleteAssetsMock).toHaveBeenCalledWith(expect.objectContaining({ id: "due" }), expect.any(Set));
    expect(prismaMock.invitation.delete).toHaveBeenCalledWith({ where: { id: "due" } });
    expect(deleteAssetsMock.mock.invocationCallOrder[0]).toBeLessThan(prismaMock.invitation.delete.mock.invocationCallOrder[0]);
  });

  it("keeps a free one 2 weeks and a paid one 2 months", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation("free-due", "2028-03-27T00:00:00Z", { oldTerms: false }),
      invitation("free-not-yet", "2028-03-28T00:00:00Z", { oldTerms: false }),
      invitation("paid-due", "2028-02-09T00:00:00Z", { oldTerms: false, planId: "p1" }),
      invitation("paid-not-yet", "2028-03-01T00:00:00Z", { oldTerms: false, planId: "p1" }),
    ]);
    prismaMock.invitation.delete.mockResolvedValue({} as never);
    await callRoute();
    expect(prismaMock.invitation.delete.mock.calls.map(([a]) => a.where.id)).toEqual(["free-due", "paid-due"]);
  });

  it("gives everyone 6 months until the older invitations have been told apart", async () => {
    prismaMock.platformConfig.findUnique.mockImplementation((async ({ where }: { where: { key: string } }) =>
      where.key === RETENTION_STARTED_KEY ? { value: "2027-01-01T00:00:00.000Z" } : null) as never);
    prismaMock.invitation.findMany.mockResolvedValue([invitation("free", "2028-03-01T00:00:00Z", { oldTerms: false })]);
    expect(await (await callRoute()).json()).toEqual({ warned: 0, deleted: 0, failed: 0 });
  });

  it("emails the owner 3 days before, once, and deletes nothing without that", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation("soon", "2028-03-30T00:00:00Z", { oldTerms: false, deletionWarnedAt: null }), // due on the 13th
      invitation("late", "2028-01-01T00:00:00Z", { oldTerms: false, deletionWarnedAt: null }), // lost its plan after the event
      invitation("just-warned", "2028-01-01T00:00:00Z", { oldTerms: false, deletionWarnedAt: new Date("2028-04-09T03:00:00Z") }),
    ]);
    expect(await (await callRoute()).json()).toEqual({ warned: 2, deleted: 0, failed: 0 });
    expect(sendEmail).toHaveBeenCalledTimes(2);
    for (const [mail] of vi.mocked(sendEmail).mock.calls) {
      expect(mail.to).toBe("ana@exemplo.com");
      expect(mail.subject).toBe("O seu convite vai ser apagado a 13 de abril de 2028");
    }
    expect(prismaMock.invitation.update).toHaveBeenCalledWith({ where: { id: "soon" }, data: { deletionWarnedAt: now } });
  });

  it("only asks for invitations with a date", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([]);
    await callRoute();
    const where = prismaMock.invitation.findMany.mock.calls[0][0]?.where as { eventDate: { not: null; lte: Date } };
    expect(where.eventDate.not).toBeNull();
    expect(where.eventDate.lte.getTime()).toBeLessThan(now.getTime());
  });

  it("on its first run records when retention started and deletes nothing for 30 days", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    prismaMock.platformConfig.create.mockResolvedValue({} as never);
    prismaMock.invitation.findMany.mockResolvedValue([invitation("old", "2025-01-01T00:00:00Z")]);

    const res = await callRoute();
    expect(await res.json()).toEqual({ warned: 0, deleted: 0, failed: 0 });
    expect(prismaMock.platformConfig.create).toHaveBeenCalledWith({ data: { key: RETENTION_STARTED_KEY, value: "2028-04-10T03:00:00.000Z" } });
    expect(prismaMock.invitation.delete).not.toHaveBeenCalled();
  });

  it("counts a failure and carries on with the next", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation("a", "2027-09-01T00:00:00Z"),
      invitation("b", "2027-09-02T00:00:00Z"),
    ]);
    prismaMock.invitation.delete.mockRejectedValueOnce(new Error("db down")).mockResolvedValueOnce({} as never);

    const res = await callRoute();
    expect(await res.json()).toEqual({ warned: 0, deleted: 1, failed: 1 });
  });
});
