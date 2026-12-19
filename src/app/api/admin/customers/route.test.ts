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
});
