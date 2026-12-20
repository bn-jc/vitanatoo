import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
import { withSession } from "@/test/apiTestUtils";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { PUT } from "./route";

const put = (limit: unknown) => PUT(
  new Request("http://localhost/api/admin/invitations/i1/whatsapp", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ limit }) }),
  { params: Promise.resolve({ id: "i1" }) },
);
const admin = { user: { id: "a1", phone: "842217064", name: "Ben" } };
const customer = { user: { id: "c1", phone: "841111111", name: "Maria" } };

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_PHONES", "842217064");
  prismaMock.invitation.findUnique.mockResolvedValue({ id: "i1" } as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("PUT /api/admin/invitations/[id]/whatsapp", () => {
  it("lets an admin approve with a number of guests, or withdraw", async () => {
    expect((await withSession(admin, () => put(150))).status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenCalledWith({ where: { id: "i1" }, data: { whatsappGuestLimit: 150 } });
    expect((await withSession(admin, () => put(null))).status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenLastCalledWith({ where: { id: "i1" }, data: { whatsappGuestLimit: null } });
  });

  it("refuses a customer approving their own invitation", async () => {
    expect((await withSession(customer, () => put(150))).status).toBe(401);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("refuses a number that isn't a whole number from 1 to 5000", async () => {
    for (const bad of [0, -3, 2.5, "150", 9000]) expect((await withSession(admin, () => put(bad))).status).toBe(400);
  });
});
