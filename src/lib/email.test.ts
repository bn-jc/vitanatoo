import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const { sendMailMock, createTransportMock } = vi.hoisted(() => {
  const sendMailMock = vi.fn();
  const createTransportMock = vi.fn(() => ({ sendMail: sendMailMock }));
  return { sendMailMock, createTransportMock };
});
vi.mock("nodemailer", () => ({
  default: { createTransport: createTransportMock },
}));

import { sendEmail } from "./email";

function stubSmtpEnv() {
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_PORT", "587");
  vi.stubEnv("SMTP_USER", "owner@example.com");
  vi.stubEnv("SMTP_PASSWORD", "app-password");
}

beforeEach(() => {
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
