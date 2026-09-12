import { describe, it, expect } from "vitest";
import { validateMZPhoneClient } from "./phoneValidation";

describe("validateMZPhoneClient", () => {
  it("allows an empty phone (optional field)", () => {
    expect(validateMZPhoneClient("")).toBeNull();
  });

  it.each(["82", "83", "84", "85", "86", "87"])(
    "accepts a valid 9-digit number with network prefix %s",
    (prefix) => {
      expect(validateMZPhoneClient(`${prefix}1234567`)).toBeNull();
    }
  );

  it("accepts a number with the 258 country code prefix", () => {
    expect(validateMZPhoneClient("258841234567")).toBeNull();
  });

  it("strips non-digit formatting before validating", () => {
    expect(validateMZPhoneClient("84 123-4567")).toBeNull();
    expect(validateMZPhoneClient("+258 84 123 4567")).toBeNull();
  });

  it("rejects an unknown network prefix", () => {
    expect(validateMZPhoneClient("811234567")).not.toBeNull();
  });

  it("rejects a number with the wrong digit count", () => {
    expect(validateMZPhoneClient("8412345")).not.toBeNull();
    expect(validateMZPhoneClient("841234567890")).not.toBeNull();
  });
});
