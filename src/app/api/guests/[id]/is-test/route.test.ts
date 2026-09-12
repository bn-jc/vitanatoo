import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { makeParams } from "@/test/apiTestUtils";
import { GET } from "./route";

beforeEach(() => resetPrismaMock());

describe("GET /api/guests/[id]/is-test", () => {
  it("returns isTest:false when the guest doesn't exist", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await GET(new Request("http://localhost/x"), makeParams({ id: "g1" }));
    await expect(res.json()).resolves.toEqual({ isTest: false });
  });

  it("returns isTest:false when the invitation is already paid", async () => {
    prismaMock.guest.findUnique.mockResolvedValue({ id: "g1", invitationId: "inv1", invitation: { isPaid: true } } as never);
    const res = await GET(new Request("http://localhost/x"), makeParams({ id: "g1" }));
    await expect(res.json()).resolves.toEqual({ isTest: false });
    expect(prismaMock.guest.findFirst).not.toHaveBeenCalled();
  });

  it("returns isTest:true when this guest is the oldest on an unpaid invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue({ id: "g1", invitationId: "inv1", invitation: { isPaid: false } } as never);
    prismaMock.guest.findFirst.mockResolvedValue({ id: "g1" } as never);
    const res = await GET(new Request("http://localhost/x"), makeParams({ id: "g1" }));
    await expect(res.json()).resolves.toEqual({ isTest: true });
  });

  it("returns isTest:false when a different guest is the oldest", async () => {
    prismaMock.guest.findUnique.mockResolvedValue({ id: "g1", invitationId: "inv1", invitation: { isPaid: false } } as never);
    prismaMock.guest.findFirst.mockResolvedValue({ id: "some-other-guest" } as never);
    const res = await GET(new Request("http://localhost/x"), makeParams({ id: "g1" }));
    await expect(res.json()).resolves.toEqual({ isTest: false });
  });

  it("fails safe with isTest:false on a database error", async () => {
    prismaMock.guest.findUnique.mockRejectedValue(new Error("db down"));
    const res = await GET(new Request("http://localhost/x"), makeParams({ id: "g1" }));
    await expect(res.json()).resolves.toEqual({ isTest: false });
  });
});
