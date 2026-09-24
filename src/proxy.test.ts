import { describe, it, expect, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { encrypt, type SessionPayload } from "@/lib/auth";
import { proxy } from "./proxy";

function req(path: string, cookie?: string) {
  return new NextRequest(`http://localhost${path}`, { headers: cookie ? { cookie } : {} });
}

async function sessionCookie() {
  const token = await encrypt({ user: { id: "u1", phone: "841234567", name: "Ana" }, expires: new Date() } as SessionPayload);
  return `session=${token}`;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("proxy() in marketing mode", () => {
  it("lets the public brand pages through untouched", async () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    for (const path of ["/", "/demos", "/demo-onyx", "/api/health"]) {
      expect(await proxy(req(path))).toBeUndefined();
    }
  });

  it("404s owner/guest pages via a rewrite to the not-found page", async () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    for (const path of ["/login", "/dashboard", "/sabado/ana-silva"]) {
      const res = await proxy(req(path));
      expect(res?.status).toBe(404);
      expect(res?.headers.get("x-middleware-rewrite")).toContain("/_not-found");
    }
  });

  it("404s API routes with JSON, including the auth routes", async () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    for (const path of ["/api/auth/login", "/api/guests/1", "/api/upload"]) {
      const res = await proxy(req(path));
      expect(res?.status).toBe(404);
      expect(await res?.json()).toEqual({ error: "Not found" });
    }
  });

  it("never rolls a session cookie", async () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    expect(await proxy(req("/", await sessionCookie()))).toBeUndefined();
  });
});

describe("proxy() in couple mode", () => {
  it("404s the brand site's /terms", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect((await proxy(req("/terms")))?.status).toBe(404);
  });

  it("rolls the session cookie on ordinary requests", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    const res = await proxy(req("/dashboard", await sessionCookie()));
    expect(res?.cookies.get("session")?.value).toBeTruthy();
  });

  it("leaves /api/auth/* alone (those routes set the cookie themselves)", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(await proxy(req("/api/auth/login", await sessionCookie()))).toBeUndefined();
  });

  it("is a no-op without a session cookie", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(await proxy(req("/sabado/ana-silva"))).toBeUndefined();
  });
});
