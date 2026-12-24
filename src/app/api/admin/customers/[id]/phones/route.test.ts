import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { DELETE, POST, PUT } from "./route";

const call = (handler: typeof POST, phone: string, secret = "s3cret") =>
  handler(new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
    body: JSON.stringify({ phone }),
  }), { params: Promise.resolve({ id: "u1" }) });

/** Users found by id are the customer; by phone, whoever `owners` says. */
let owners: Record<string, object>;

beforeEach(() => {
  resetPrismaMock();
  owners = {};
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
  vi.stubEnv("ADMIN_PHONES", "849999999");
  prismaMock.user.findUnique.mockImplementation((async ({ where }: { where: { id?: string; phone?: string } }) =>
    where.id ? { id: "u1", phone: "841234567" } : owners[where.phone!] ?? null) as never);
  prismaMock.loginPhone.findUnique.mockResolvedValue(null);
  prismaMock.loginPhone.deleteMany.mockResolvedValue({ count: 1 });
  prismaMock.$transaction.mockImplementation((async (fn: (tx: typeof prismaMock) => unknown) => fn(prismaMock)) as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("/api/admin/customers/[id]/phones", () => {
  it("is ours only", async () => {
    for (const handler of [POST, PUT, DELETE]) expect((await call(handler, "851112222", "wrong")).status).toBe(401);
    vi.stubEnv("INSTANCE_MODE", "couple");
    for (const handler of [POST, PUT, DELETE]) expect((await call(handler, "851112222")).status).toBe(404);
  });

  it("adds a number, cleaned", async () => {
    expect((await call(POST, "85 111 2222")).status).toBe(201);
    expect(prismaMock.loginPhone.create).toHaveBeenCalledWith({ data: { phone: "851112222", userId: "u1" } });
  });

  it("refuses a bad number and one that already has an account, its own or added", async () => {
    expect((await call(POST, "123")).status).toBe(400);
    owners["851112222"] = { id: "u2" };
    expect((await call(POST, "851112222")).status).toBe(409);
    owners = {};
    prismaMock.loginPhone.findUnique.mockResolvedValue({ phone: "851112222" } as never);
    expect((await call(POST, "851112222")).status).toBe(409);
    expect(prismaMock.loginPhone.create).not.toHaveBeenCalled();
  });

  it("keeps admin accounts and admin numbers out", async () => {
    expect((await call(POST, "849999999")).status).toBe(400);
    expect((await call(PUT, "849999999")).status).toBe(400);
    vi.stubEnv("ADMIN_PHONES", "841234567");
    expect((await call(POST, "851112222")).status).toBe(400);
    expect((await call(PUT, "851112222")).status).toBe(400);
    expect(prismaMock.loginPhone.create).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("makes an added number the main one, keeping the old one and ending the sessions", async () => {
    expect((await call(PUT, "851112222")).status).toBe(200);
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { phone: "851112222", sessionVersion: { increment: 1 } } });
    expect(prismaMock.loginPhone.create).toHaveBeenCalledWith({ data: { phone: "841234567", userId: "u1" } });
  });

  it("takes an added number off and ends the account's sessions", async () => {
    expect((await call(DELETE, "851112222")).status).toBe(200);
    expect(prismaMock.loginPhone.deleteMany).toHaveBeenCalledWith({ where: { phone: "851112222", userId: "u1" } });
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { sessionVersion: { increment: 1 } } });
  });

  it("changes nothing for a number that isn't an added one of this account", async () => {
    prismaMock.loginPhone.deleteMany.mockResolvedValue({ count: 0 });
    for (const handler of [PUT, DELETE]) expect((await call(handler, "841234567")).status).toBe(404);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});
