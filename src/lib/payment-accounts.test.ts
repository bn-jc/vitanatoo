import { afterEach, describe, expect, it, vi } from "vitest";
import { getPaymentAccounts } from "./payment-accounts";

const set = (mpesa: string, emola: string, name = "") => {
  vi.stubEnv("PAY_MPESA_NUMBER", mpesa);
  vi.stubEnv("PAY_EMOLA_NUMBER", emola);
  vi.stubEnv("PAY_ACCOUNT_NAME", name);
};
afterEach(() => vi.unstubAllEnvs());

describe("getPaymentAccounts", () => {
  it("reads the numbers however they're written, and one alone is enough", () => {
    set("+258 84 000 0000", "860 000 000", " Vitana ");
    expect(getPaymentAccounts()).toEqual({ mpesa: "840000000", emola: "860000000", name: "Vitana" });
    set("", "870000000");
    expect(getPaymentAccounts()).toEqual({ mpesa: null, emola: "870000000", name: null });
  });

  it("shows no number that's mistyped or of the other network", () => {
    set("", "");
    expect(getPaymentAccounts()).toBeNull();
    set("860000000", "840000000");
    expect(getPaymentAccounts()).toBeNull();
    set("84000000", "860000000");
    expect(getPaymentAccounts()).toMatchObject({ mpesa: null, emola: "860000000" });
  });
});
