import { describe, it, expect } from "vitest";
import { validateMozambicanPhone, formatPhoneNumber, hashOtpCode, verifyOtpCode } from "./sms";

describe("validateMozambicanPhone", () => {
  it.each(["82", "83", "84", "85", "86", "87"])(
    "accepts a valid 9-digit number with network prefix %s",
    (prefix) => {
      const result = validateMozambicanPhone(`${prefix}1234567`);
      expect(result).toEqual({ valid: true, cleanPhone: `${prefix}1234567` });
    }
  );

  it("strips non-digit formatting", () => {
    expect(validateMozambicanPhone("84 123-4567")).toEqual({ valid: true, cleanPhone: "841234567" });
  });

  it("strips the 258 country code when the full number is 12 digits", () => {
    expect(validateMozambicanPhone("258841234567")).toEqual({ valid: true, cleanPhone: "841234567" });
  });

  it("does not strip 258 if it would leave the wrong digit count", () => {
    // Only an exact 12-digit "258 + 9 digits" is treated as country-coded —
    // a shorter/garbled string starting with 258 is left as-is and fails.
    const result = validateMozambicanPhone("2588412");
    expect(result.valid).toBe(false);
  });

  it("rejects an unknown network prefix", () => {
    const result = validateMozambicanPhone("811234567");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.error).toContain("Telemóvel inválido");
  });

  it("rejects a number with too few or too many digits", () => {
    expect(validateMozambicanPhone("8412345").valid).toBe(false);
    expect(validateMozambicanPhone("841234567890").valid).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(validateMozambicanPhone("").valid).toBe(false);
  });
});

describe("formatPhoneNumber", () => {
  it("prefixes a valid local number with the 258 country code", () => {
    expect(formatPhoneNumber("841234567")).toBe("258841234567");
  });

  it("normalizes a formatted valid number the same way", () => {
    expect(formatPhoneNumber("+258 84 123 4567")).toBe("258841234567");
  });

  it("falls back to digit-stripping for an unrecognized/invalid number", () => {
    expect(formatPhoneNumber("not-a-phone-123")).toBe("123");
  });
});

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
