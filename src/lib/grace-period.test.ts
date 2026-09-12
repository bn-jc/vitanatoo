import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { getGracePeriodHours, getGracePeriodInfo, isInvitationActive } from "./grace-period";

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getGracePeriodHours", () => {
  it("returns the configured value when present and numeric", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "48" } as never);
    expect(await getGracePeriodHours()).toBe(48);
  });

  it("defaults to 24 when no config row exists", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    expect(await getGracePeriodHours()).toBe(24);
  });

  it("defaults to 24 when the configured value isn't numeric", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "not-a-number" } as never);
    expect(await getGracePeriodHours()).toBe(24);
  });

  it("defaults to 24 if the database query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.platformConfig.findUnique.mockRejectedValue(new Error("db down"));
    expect(await getGracePeriodHours()).toBe(24);
  });
});

describe("getGracePeriodInfo", () => {
  it("is never active for a paid invitation, and doesn't query config", async () => {
    const info = await getGracePeriodInfo({ isPaid: true, createdAt: new Date() });
    expect(info).toEqual({ isActive: false, remainingMs: 0, gracePeriodHours: 24 });
    expect(prismaMock.platformConfig.findUnique).not.toHaveBeenCalled();
  });

  it("is active when still within the grace window", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "24" } as never);
    // Created 1 hour ago, 24h window → 23h remaining.
    const createdAt = new Date("2026-06-15T11:00:00Z");
    const info = await getGracePeriodInfo({ isPaid: false, createdAt });
    expect(info.isActive).toBe(true);
    expect(info.gracePeriodHours).toBe(24);
    expect(info.remainingMs).toBe(23 * 60 * 60 * 1000);
  });

  it("is not active once the grace window has elapsed", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "24" } as never);
    const createdAt = new Date("2026-06-10T12:00:00Z"); // 5 days ago
    const info = await getGracePeriodInfo({ isPaid: false, createdAt });
    expect(info.isActive).toBe(false);
    expect(info.remainingMs).toBe(0);
  });

  it("accepts createdAt as an ISO string as well as a Date", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "24" } as never);
    const info = await getGracePeriodInfo({ isPaid: false, createdAt: "2026-06-15T11:00:00Z" });
    expect(info.isActive).toBe(true);
  });
});

describe("isInvitationActive", () => {
  it("is true for a paid invitation", async () => {
    expect(await isInvitationActive({ isPaid: true, createdAt: new Date() })).toBe(true);
  });

  it("is true for an unpaid invitation still within grace", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "24" } as never);
    expect(
      await isInvitationActive({ isPaid: false, createdAt: new Date("2026-06-15T11:00:00Z") })
    ).toBe(true);
  });

  it("is false for an unpaid invitation past grace", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "grace_period_hours", value: "24" } as never);
    expect(
      await isInvitationActive({ isPaid: false, createdAt: new Date("2026-06-10T12:00:00Z") })
    ).toBe(false);
  });
});
