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
      [
        "mpesa_number",
        "emola_number",
        "mkesh_number",
        "mpesa_name",
        "price_tier1",
        "price_tier2",
        "price_tier3",
        "tier1_max_guests",
        "tier2_max_guests",
        "grace_period_hours",
        "support_email",
        "support_msisdn",
        "admin_notify_emails",
        "accounting_notify_emails",
      ].sort()
    );
  });

  it("price and limit values parse to sane positive numbers", () => {
    expect(Number(DEFAULT_CONFIG.price_tier1)).toBeGreaterThan(0);
    expect(Number(DEFAULT_CONFIG.price_tier2)).toBeGreaterThan(Number(DEFAULT_CONFIG.price_tier1));
    expect(Number(DEFAULT_CONFIG.price_tier3)).toBeGreaterThan(Number(DEFAULT_CONFIG.price_tier2));
    expect(Number(DEFAULT_CONFIG.tier1_max_guests)).toBeGreaterThan(0);
    expect(Number(DEFAULT_CONFIG.tier2_max_guests)).toBeGreaterThan(Number(DEFAULT_CONFIG.tier1_max_guests));
    expect(Number(DEFAULT_CONFIG.grace_period_hours)).toBeGreaterThan(0);
  });
});
