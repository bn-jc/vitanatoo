import { describe, it, expect } from "vitest";
import { hashOtpCode, verifyOtpCode } from "./sms";

describe("hashOtpCode / verifyOtpCode", () => {
  it("round-trips: a hash verifies against its own plaintext", async () => {
    const hash = await hashOtpCode("123456");
    expect(await verifyOtpCode("123456", hash)).toBe(true);
  });

  it("rejects the wrong code against a hash", async () => {
    const hash = await hashOtpCode("123456");
    expect(await verifyOtpCode("000000", hash)).toBe(false);
  });
});
