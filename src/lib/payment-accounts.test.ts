import { describe, expect, it } from "vitest";
import { parsePaymentAccounts, paymentAccountLines } from "./payment-accounts";

const mpesa = { number: "840000000", name: "Ana Silva" };

describe("parsePaymentAccounts", () => {
  it("reads the numbers however they're written, and one alone is enough", () => {
    expect(parsePaymentAccounts({ mpesa: { number: "+258 84 000 0000", name: "  Ana   Silva " }, emola: { number: "", name: "" } }))
      .toEqual({ accounts: { mpesa, emola: null } });
    expect(parsePaymentAccounts(null)).toEqual({ accounts: { mpesa: null, emola: null } });
  });

  it.each([
    ["the two networks swapped", { mpesa: { number: "860000000", name: "Ana" } }, "84 ou 85"],
    ["a digit missing", { emola: { number: "86000000", name: "Ana" } }, "Número e-Mola"],
    ["no name", { mpesa: { number: "840000000", name: " " } }, "Falta o nome da conta M-Pesa"],
    ["a name alone", { emola: { number: "", name: "Ana" } }, "Falta o número e-Mola"],
  ])("refuses %s, saying why", (_what, input, reason) => {
    expect(parsePaymentAccounts(input).error).toContain(reason);
  });

  it("writes them out", () => {
    expect(paymentAccountLines({ mpesa, emola: null })).toEqual(["M-Pesa: 84 000 0000, em nome de Ana Silva"]);
  });
});
