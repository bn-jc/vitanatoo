import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/login-code", () => ({ sendCodeByWhatsApp: vi.fn(), checkCode: vi.fn() }));
vi.mock("@/lib/auth", () => ({ login: vi.fn() }));

import { POST as signupStart } from "./start/route";
import { POST as signupVerify } from "./verify/route";
import { POST as signupCheck } from "./check/route";
import { POST as codeSend } from "../code/send/route";
import { POST as codeVerify } from "../code/verify/route";
import { POST as passwordLogin } from "../login/route";
import { checkCode, sendCodeByWhatsApp } from "@/lib/login-code";
import { login } from "@/lib/auth";

let ip = 0;
const post = (handler: (r: NextRequest) => Promise<Response>, body: unknown) =>
  handler(new NextRequest("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.9.0.${++ip}` },
    body: JSON.stringify(body),
  }));
const details = { name: "Luísa Chambule", phone: "84 123 4567", email: "luisa@gmail.com", handle: "luisa" };

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(sendCodeByWhatsApp).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(checkCode).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(login).mockReset();
  vi.stubEnv("INSTANCE_MODE", "platform");
  prismaMock.user.findUnique.mockResolvedValue(null);
  prismaMock.loginPhone.findUnique.mockResolvedValue(null);
  prismaMock.user.findMany.mockResolvedValue([]);
});
afterEach(() => vi.unstubAllEnvs());

describe("sign-up", () => {
  it("sends a code to the phone once the details are fine", async () => {
    const res = await post(signupStart, details);
    expect(res.status).toBe(200);
    expect(sendCodeByWhatsApp).toHaveBeenCalledWith("841234567");
  });

  it("refuses a phone or link name that's taken, saying which, and sends nothing", async () => {
    prismaMock.user.findUnique.mockImplementation((async ({ where }: { where: { phone?: string } }) => (where.phone ? { id: "u0" } : null)) as never);
    const res = await post(signupStart, details);
    expect(res.status).toBe(400);
    expect((await res.json()).problems.phone).toMatch(/já tem conta/);
    expect(sendCodeByWhatsApp).not.toHaveBeenCalled();
  });

  it("creates the account and logs in only with the right code", async () => {
    prismaMock.user.create.mockImplementation((async ({ data }: { data: object }) => ({ id: "u1", sessionVersion: 0, ...data })) as never);
    const res = await post(signupVerify, { ...details, code: "123456" });
    expect(res.status).toBe(201);
    expect(prismaMock.user.create.mock.calls[0][0].data).toEqual({ phone: "841234567", handle: "luisa", name: "Luísa Chambule", email: "luisa@gmail.com" });
    expect(login).toHaveBeenCalled();

    vi.mocked(checkCode).mockResolvedValue({ ok: false, status: 400, error: "Código incorreto." });
    prismaMock.user.create.mockClear();
    expect((await post(signupVerify, { ...details, code: "000000" })).status).toBe(400);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("offers free link names when the one typed is taken", async () => {
    prismaMock.user.findUnique.mockImplementation((async ({ where }: { where: { handle?: string } }) => (where.handle === "luisa" ? { id: "u0" } : null)) as never);
    prismaMock.user.findMany.mockResolvedValue([{ handle: "luisa-chambule" }] as never);
    const body = await (await post(signupCheck, { name: "Luísa Chambule", handle: "luisa" })).json();
    expect(body.handle).toMatch(/em uso/);
    const nextYear = new Date().getFullYear() + 1;
    expect(body.suggestions).toEqual([`luisa-chambule-${nextYear}`, `luisa-${nextYear}`, "luisa-chambule-convites"]);
  });
});

describe("login by code", () => {
  it("answers the same whether or not the number has an account, sending only to accounts", async () => {
    const none = await (await post(codeSend, { phone: "841234567" })).json();
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1" } as never);
    const some = await (await post(codeSend, { phone: "841234567" })).json();
    expect(none).toEqual(some);
    expect(sendCodeByWhatsApp).toHaveBeenCalledTimes(1);
  });

  it("logs the account in with the right code, and nobody without an account", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1", phone: "841234567", name: "Luísa", sessionVersion: 0, failedLoginAttempts: 0, loginLockedUntil: null } as never);
    expect((await post(codeVerify, { phone: "841234567", code: "123456" })).status).toBe(200);
    expect(login).toHaveBeenCalledTimes(1);
    prismaMock.user.findUnique.mockResolvedValue(null);
    expect((await post(codeVerify, { phone: "841234567", code: "123456" })).status).toBe(400);
    expect(login).toHaveBeenCalledTimes(1);
  });
});

describe("a number added to an account from /admin", () => {
  const added = { phone: "851112222", user: { id: "u1", phone: "841234567", name: "Luísa", sessionVersion: 0, failedLoginAttempts: 0, loginLockedUntil: null } };
  beforeEach(() => { prismaMock.loginPhone.findUnique.mockResolvedValue(added as never); });

  it("gets its own code and logs in to that account", async () => {
    await post(codeSend, { phone: "851112222" });
    expect(sendCodeByWhatsApp).toHaveBeenCalledWith("851112222");
    expect((await post(codeVerify, { phone: "851112222", code: "123456" })).status).toBe(200);
    expect(login).toHaveBeenCalledWith(added.user);
  });

  it("never logs in to an admin account", async () => {
    vi.stubEnv("ADMIN_PHONES", "841234567");
    expect((await post(codeVerify, { phone: "851112222", code: "123456" })).status).toBe(400);
    expect(login).not.toHaveBeenCalled();
  });

  it("can't sign up for another account", async () => {
    const res = await post(signupStart, { ...details, phone: "851112222" });
    expect((await res.json()).problems.phone).toMatch(/já tem conta/);
  });
});

describe("which deployment has what", () => {
  it("has no sign-up or code login on a couple's instance, and no password login on the shared app", async () => {
    expect((await post(passwordLogin, { phone: "841234567", password: "x" })).status).toBe(404);
    vi.stubEnv("INSTANCE_MODE", "couple");
    for (const handler of [signupStart, signupVerify, signupCheck, codeSend, codeVerify]) {
      expect((await post(handler, details)).status).toBe(404);
    }
  });
});
