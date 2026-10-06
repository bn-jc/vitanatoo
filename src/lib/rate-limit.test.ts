import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { checkRateLimit, getClientIp } from "./rate-limit";

// The module keeps a single, shared, module-level Map across every test in
// this file (and the whole "node" Vitest worker) — always use a fresh,
// unique ip/prefix per test to avoid cross-test pollution rather than trying
// to reset the module.
let counter = 0;
const freshIp = () => `192.0.2.${++counter}`;

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows the first request for a fresh key", () => {
    expect(checkRateLimit(freshIp(), "test", 3, 1000)).toBe(true);
  });

  it("allows repeated requests under the max within the window", () => {
    const ip = freshIp();
    expect(checkRateLimit(ip, "test", 3, 1000)).toBe(true);
    expect(checkRateLimit(ip, "test", 3, 1000)).toBe(true);
    expect(checkRateLimit(ip, "test", 3, 1000)).toBe(true);
  });

  it("blocks once the max requests in the window is reached", () => {
    const ip = freshIp();
    expect(checkRateLimit(ip, "test", 2, 1000)).toBe(true);
    expect(checkRateLimit(ip, "test", 2, 1000)).toBe(true);
    expect(checkRateLimit(ip, "test", 2, 1000)).toBe(false);
  });

  it("resets once the window has elapsed", () => {
    const ip = freshIp();
    expect(checkRateLimit(ip, "test", 1, 1000)).toBe(true);
    expect(checkRateLimit(ip, "test", 1, 1000)).toBe(false);
    vi.advanceTimersByTime(1001);
    expect(checkRateLimit(ip, "test", 1, 1000)).toBe(true);
  });

  it("tracks different prefixes for the same ip independently", () => {
    const ip = freshIp();
    expect(checkRateLimit(ip, "login", 1, 1000)).toBe(true);
    expect(checkRateLimit(ip, "login", 1, 1000)).toBe(false);
    expect(checkRateLimit(ip, "signup", 1, 1000)).toBe(true);
  });

  it("tracks different ips for the same prefix independently", () => {
    expect(checkRateLimit(freshIp(), "shared", 1, 1000)).toBe(true);
    expect(checkRateLimit(freshIp(), "shared", 1, 1000)).toBe(true);
  });

  it("uses sensible defaults (prefix='default', maxRequests=10, windowMs=60s) when omitted", () => {
    const ip = freshIp();
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(ip)).toBe(true);
    }
    expect(checkRateLimit(ip)).toBe(false);
  });
});

describe("getClientIp", () => {
  const req = (headers: Record<string, string>) => new Request("http://localhost/x", { headers });

  it("takes the first x-forwarded-for hop", () => {
    expect(getClientIp(req({ "x-forwarded-for": " 1.2.3.4 , 10.0.0.1", "x-real-ip": "5.6.7.8" }))).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip, then to \"unknown\"", () => {
    expect(getClientIp(req({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(getClientIp(req({}))).toBe("unknown");
  });
});
