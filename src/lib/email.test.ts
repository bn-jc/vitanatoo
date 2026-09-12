import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { sendEmail, notifyAdmins } from "./email";

beforeEach(() => {
  resetPrismaMock();
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("sendEmail", () => {
  it("returns false (not true — asymmetric with sms.ts's bypass) and warns when PLUNK_API_KEY is absent", async () => {
    vi.stubEnv("PLUNK_API_KEY", "");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(false);
    expect(warnSpy).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts to Plunk with a Bearer token and returns true on success", async () => {
    vi.stubEnv("PLUNK_API_KEY", "test-key");
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.useplunk.com/v1/send",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer test-key" }),
        body: JSON.stringify({ to: "a@b.com", subject: "Hi", body: "Hello", subscribed: true }),
      })
    );
  });

  it("returns false and logs when Plunk responds with a non-ok status", async () => {
    vi.stubEnv("PLUNK_API_KEY", "test-key");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500, text: async () => "boom" }));

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });

  it("returns false and logs when fetch throws", async () => {
    vi.stubEnv("PLUNK_API_KEY", "test-key");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe("notifyAdmins", () => {
  beforeEach(() => {
    // Force sendEmail's bypass path (no fetch call) so we can assert purely
    // on how many recipients notifyAdmins resolved, via the warn spy.
    vi.stubEnv("PLUNK_API_KEY", "");
  });

  it("sends to the admin_notify_emails from platformConfig for the default ADMIN_ONLY target", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ value: "admin1@x.com,admin2@x.com" } as never);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await notifyAdmins("Subject", "<p>body</p>");

    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(prismaMock.platformConfig.findUnique).toHaveBeenCalledWith({ where: { key: "admin_notify_emails" } });
    expect(prismaMock.platformConfig.findUnique).toHaveBeenCalledTimes(1); // accounting not queried
  });

  it("falls back to ADMIN_NOTIFY_EMAILS env var when no config row exists", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    vi.stubEnv("ADMIN_NOTIFY_EMAILS", "fallback@x.com");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await notifyAdmins("Subject", "<p>body</p>");

    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("also queries and merges accounting emails, deduplicated, for target ALL", async () => {
    prismaMock.platformConfig.findUnique
      .mockResolvedValueOnce({ value: "shared@x.com,admin@x.com" } as never)
      .mockResolvedValueOnce({ value: "shared@x.com,accounting@x.com" } as never);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await notifyAdmins("Subject", "<p>body</p>", "ALL");

    // 3 unique addresses: shared@x.com, admin@x.com, accounting@x.com
    expect(warnSpy).toHaveBeenCalledTimes(3);
    expect(prismaMock.platformConfig.findUnique).toHaveBeenCalledTimes(2);
  });

  it("skips sending entirely when no valid recipient emails are configured", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ value: "" } as never);
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await notifyAdmins("Subject", "<p>body</p>");

    expect(warnSpy).not.toHaveBeenCalled();
    expect(infoSpy).toHaveBeenCalled();
  });

  it("filters out entries without an '@' as invalid", async () => {
    prismaMock.platformConfig.findUnique.mockResolvedValue({ value: "not-an-email, valid@x.com" } as never);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await notifyAdmins("Subject", "<p>body</p>");

    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("swallows a database error instead of throwing", async () => {
    prismaMock.platformConfig.findUnique.mockRejectedValue(new Error("db down"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(notifyAdmins("Subject", "<p>body</p>")).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });
});
