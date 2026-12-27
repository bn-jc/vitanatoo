import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { POST } from "./route";

const create = (body: unknown, secret: string | null = "s3cret") =>
  POST(new Request("http://localhost/api/admin/customers", {
    method: "POST",
    headers: { "content-type": "application/json", ...(secret ? { authorization: `Bearer ${secret}` } : {}) },
    body: JSON.stringify(body),
  }));
const ayla = { handle: "ayla", phone: "84 123 4567", password: "segredo1", name: "Maria" };

describe("POST /api/admin/customers", () => {
  beforeEach(() => {
    resetPrismaMock();
    vi.stubEnv("INSTANCE_MODE", "platform");
    vi.stubEnv("ADMIN_SECRET", "s3cret");
    prismaMock.user.findFirst.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation((async ({ data }: { data: Record<string, unknown> }) => ({ id: "u1", ...data })) as never);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("creates the customer with their handle, clean phone and a hashed password", async () => {
    const res = await create(ayla);
    expect(res.status).toBe(201);
    const data = prismaMock.user.create.mock.calls[0][0].data as unknown as Record<string, string>;
    expect(data).toMatchObject({ handle: "ayla", phone: "841234567", name: "Maria" });
    expect(data.password).not.toBe("segredo1");
  });

  it("needs the admin secret", async () => {
    expect((await create(ayla, null)).status).toBe(401);
    expect((await create(ayla, "wrong")).status).toBe(401);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("needs no password: the shared app logs in by WhatsApp code", async () => {
    expect((await create({ handle: ayla.handle, phone: ayla.phone, name: ayla.name })).status).toBe(201);
    expect(prismaMock.user.create.mock.calls[0][0].data.password).toBeNull();
  });

  it("doesn't exist outside the shared app", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect((await create(ayla)).status).toBe(404);
  });

  it("refuses a reserved or malformed handle, a bad phone and a short password", async () => {
    for (const body of [{ ...ayla, handle: "dashboard" }, { ...ayla, handle: "A yla" }, { ...ayla, phone: "123" }, { ...ayla, password: "123" }]) {
      expect((await create(body)).status).toBe(400);
    }
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("refuses a handle or phone that already has an account", async () => {
    prismaMock.user.findFirst.mockResolvedValue({ handle: "ayla" } as never);
    const res = await create(ayla);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/nome no link/);
  });

  it("refuses a phone that already logs in to another account", async () => {
    prismaMock.loginPhone.findUnique.mockResolvedValue({ phone: "841234567" } as never);
    expect((await create(ayla)).status).toBe(409);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("lists the customers found, in full, with their invitations and guest counts", async () => {
    const inv = { id: "i1", title: "Ayla faz 1 ano", type: "birthday", status: "PUBLISHED", slug: "ayla-1", ownerHandle: "ayla", previewCode: "abc", _count: { guests: 40 } };
    const other = { id: "u2", handle: "rui", name: "Rui", phone: "841112222", email: null, loginPhones: [], planPayments: [], invitations: [] };
    const ayla = { id: "u1", handle: "ayla", name: "Maria", phone: "841234567", email: null, createdAt: new Date("2026-12-18"), loginPhones: [{ phone: "851112222" }], planPayments: [], invitations: [inv] };
    prismaMock.user.findMany.mockResolvedValueOnce([other, ayla] as never).mockResolvedValueOnce([ayla] as never);
    vi.mocked(prismaMock.guest.groupBy as () => Promise<unknown>).mockResolvedValue([{ invitationId: "i1", _sum: { count: 75 } }]);
    const { GET } = await import("./route");
    const res = await GET(new Request("http://localhost/api/admin/customers?q=maria&take=25", { headers: { authorization: "Bearer s3cret" } }));
    expect(await res.json()).toMatchObject({ total: 2, matching: 1, counts: { all: 1, "no-plan": 1, unpublished: 0 }, customers: [{ handle: "ayla", isAdmin: false, extraPhones: ["851112222"], invitations: [{ id: "i1", title: "Ayla faz 1 ano", guests: 40, people: 75 }] }] });
    expect(prismaMock.user.findMany.mock.calls[1][0]).toMatchObject({ where: { id: { in: ["u1"] } } });
    expect((await GET(new Request("http://localhost/api/admin/customers"))).status).toBe(401);
  });
});
