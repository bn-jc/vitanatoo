import { describe, it, expect } from "vitest";
import { validateMozambicanPhone, validateGuestPhone, formatPhoneNumber } from "./phone";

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

describe("validateGuestPhone", () => {
  it("stores a Mozambican number as its 9 digits, with or without 258", () => {
    expect(validateGuestPhone("84 123 4567")).toEqual({ valid: true, cleanPhone: "841234567" });
    expect(validateGuestPhone("+258 84 123 4567")).toEqual({ valid: true, cleanPhone: "841234567" });
    expect(validateGuestPhone("00258841234567")).toEqual({ valid: true, cleanPhone: "841234567" });
    expect(validateGuestPhone("258841234567")).toEqual({ valid: true, cleanPhone: "841234567" });
  });

  it("accepts a foreign number written with + or 00 and stores it as E.164", () => {
    expect(validateGuestPhone("+351 912 345 678")).toEqual({ valid: true, cleanPhone: "+351912345678" });
    expect(validateGuestPhone("0027 82 123 4567")).toEqual({ valid: true, cleanPhone: "+27821234567" });
    expect(validateGuestPhone("+1 (415) 555-2671")).toEqual({ valid: true, cleanPhone: "+14155552671" });
  });

  it("accepts a foreign number whose + a spreadsheet dropped (11–15 digits)", () => {
    expect(validateGuestPhone("351912345678")).toEqual({ valid: true, cleanPhone: "+351912345678" });
  });

  it("rejects an invalid Mozambican number even with the country code", () => {
    expect(validateGuestPhone("+258 81 123 4567").valid).toBe(false);
    expect(validateGuestPhone("25884123456").valid).toBe(false);
  });

  it("rejects a bare local number that isn't Mozambican, and garbage", () => {
    expect(validateGuestPhone("811234567").valid).toBe(false);
    expect(validateGuestPhone("8412345678").valid).toBe(false);
    expect(validateGuestPhone("+123").valid).toBe(false);
    expect(validateGuestPhone("+1234567890123456").valid).toBe(false);
    expect(validateGuestPhone("").valid).toBe(false);
  });
});

describe("formatPhoneNumber with foreign numbers", () => {
  it("keeps a stored country code", () => {
    expect(formatPhoneNumber("+351912345678")).toBe("351912345678");
    expect(formatPhoneNumber("+27821234567")).toBe("27821234567");
  });

  it("doesn't mistake a short foreign number for a Mozambican one", () => {
    // 9 digits that look like a Mozambican number, but written with a +.
    expect(formatPhoneNumber("+821234567")).toBe("821234567");
  });
});
