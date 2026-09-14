import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

const { sendMailMock, createTransportMock } = vi.hoisted(() => {
  const sendMailMock = vi.fn();
  const createTransportMock = vi.fn(() => ({ sendMail: sendMailMock }));
  return { sendMailMock, createTransportMock };
});
vi.mock("nodemailer", () => ({
  default: { createTransport: createTransportMock },
}));

import { sendEmail, notifyAdmins } from "./email";

function stubSmtpEnv() {
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_PORT", "587");
  vi.stubEnv("SMTP_USER", "owner@example.com");
  vi.stubEnv("SMTP_PASSWORD", "app-password");
}

beforeEach(() => {
  resetPrismaMock();
  vi.unstubAllEnvs();
  sendMailMock.mockReset();
  createTransportMock.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("sendEmail", () => {
  it("returns true (same bypass convention as sms.ts) and warns when SMTP isn't fully configured", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(true);
    expect(warnSpy).toHaveBeenCalled();
    expect(createTransportMock).not.toHaveBeenCalled();
  });

  it("sends over SMTP with the configured account and returns true on success", async () => {
    stubSmtpEnv();
    sendMailMock.mockResolvedValue({ messageId: "id1" });

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(true);
    expect(createTransportMock).toHaveBeenCalledWith({
      host: "smtp.example.com",
      port: 587,
      secure: false,
      auth: { user: "owner@example.com", pass: "app-password" },
    });
    expect(sendMailMock).toHaveBeenCalledWith({
      from: "owner@example.com",
      to: "a@b.com",
      subject: "Hi",
      html: "Hello",
    });
  });

  it("uses SMTP_FROM as the from address when set", async () => {
    stubSmtpEnv();
    vi.stubEnv("SMTP_FROM", "Vitana <no-reply@example.com>");
    sendMailMock.mockResolvedValue({ messageId: "id1" });

    await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({ from: "Vitana <no-reply@example.com>" }));
  });

  it("treats port 465 as secure", async () => {
    stubSmtpEnv();
    vi.stubEnv("SMTP_PORT", "465");
    sendMailMock.mockResolvedValue({ messageId: "id1" });

    await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(createTransportMock).toHaveBeenCalledWith(expect.objectContaining({ secure: true }));
  });

  it("returns false and logs when sendMail throws", async () => {
    stubSmtpEnv();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    sendMailMock.mockRejectedValue(new Error("network down"));

    const result = await sendEmail({ to: "a@b.com", subject: "Hi", body: "Hello" });

    expect(result).toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe("notifyAdmins", () => {
  beforeEach(() => {
    // Leave SMTP unconfigured so sendEmail takes its bypass path (no real
    // send) and we can assert purely on how many recipients notifyAdmins
    // resolved, via the warn spy.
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
