import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG } from "./config-defaults";

describe("DEFAULT_CONFIG", () => {
  it("provides string values for every key (matches the PlatformConfig key/value table shape)", () => {
    for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
      expect(typeof value, `value for "${key}"`).toBe("string");
    }
  });

  it("defines the expected set of config keys", () => {
    expect(Object.keys(DEFAULT_CONFIG).sort()).toEqual(
      ["support_email", "support_msisdn"].sort()
    );
  });
});
