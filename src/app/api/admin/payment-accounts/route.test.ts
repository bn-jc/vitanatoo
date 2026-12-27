import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeRequest, withSession } from "@/test/apiTestUtils";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
const sendEmail = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email", () => ({ sendEmail }));
import { GET, PUT } from "./route";

const admin = { user: { id: "a1", phone: "849999999", name: "Admin" } };
const customer = { user: { id: "u1", phone: "841234567", name: "Ana" } };
const accounts = { mpesa: { number: "840000000", name: "Ana <b>" }, emola: null };
const url = "http://x/api/admin/payment-accounts";
const put = (session: typeof admin | null, body: object = accounts) => withSession(session, () => PUT(makeRequest(url, { method: "PUT", body })));

beforeEach(() => {
  resetPrismaMock();
  sendEmail.mockReset().mockResolvedValue(true);
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_PHONES", "849999999");
  vi.stubEnv("SALES_EMAIL", "nos@x.mz");
  prismaMock.user.findMany.mockResolvedValue([{ email: "admin@x.mz" }, { email: null }, { email: "Nos@x.mz" }] as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("/api/admin/payment-accounts", () => {
  it("is only for our admins", async () => {
    expect((await put(null)).status).toBe(401);
    expect((await put(customer)).status).toBe(401);
    expect((await withSession(customer, () => GET(makeRequest(url)))).status).toBe(401);
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
  });

  it("saves them and emails each of us once, saying who changed what", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ value: JSON.stringify({ mpesa: { number: "850000000", name: "Rui" }, emola: null }) } as never);
    expect((await put(admin)).status).toBe(200);
    expect(prismaMock.platformConfig.upsert.mock.calls[0][0]).toMatchObject({ where: { key: "payment.accounts" }, update: { value: JSON.stringify(accounts) } });
    expect(sendEmail.mock.calls.map(([m]) => m.to).sort()).toEqual(["admin@x.mz", "nos@x.mz"]);
    const { body } = sendEmail.mock.calls[0][0];
    for (const part of ["84 999 9999", "84 000 0000", "Ana &lt;b&gt;", "85 000 0000"]) expect(body).toContain(part);
  });

  it("sends nothing when nothing changed, and a failed email doesn't fail the save", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ value: JSON.stringify(accounts) } as never);
    await put(admin);
    expect(sendEmail).not.toHaveBeenCalled();
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    sendEmail.mockRejectedValue(new Error("smtp"));
    expect((await put(admin)).status).toBe(200);
    expect(sendEmail).toHaveBeenCalled();
  });

  it("refuses a bad number, and shows none when what's stored can't be read", async () => {
    expect((await put(admin, { mpesa: { number: "860000000", name: "Ana" } })).status).toBe(400);
    expect(prismaMock.platformConfig.upsert).not.toHaveBeenCalled();
    prismaMock.platformConfig.findUnique.mockResolvedValue({ value: "{" } as never);
    expect(await (await withSession(admin, () => GET(makeRequest(url)))).json()).toEqual({ accounts: { mpesa: null, emola: null } });
  });
});
