"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { formatPhone } from "@/lib/admin-customers";
import { WALLETS, type PaymentAccounts } from "@/lib/payment-accounts";

/** Our M-Pesa and e-Mola numbers, each with a button to copy it, and whose name it's in. */
export default function PaymentDetails({ accounts }: { accounts: PaymentAccounts }) {
  const [copied, setCopied] = useState<string | null>(null);
  const wallets = WALLETS.flatMap(({ key, label }) => {
    const account = accounts[key];
    return account ? [{ name: label, number: account.number, holder: account.name }] : [];
  });
  // Said once when both are the same person's.
  const oneHolder = wallets.every((w) => w.holder === wallets[0].holder) ? wallets[0]?.holder : null;

  const copy = async (number: string) => {
    // Where the browser won't copy, the number is there to read.
    const done = await navigator.clipboard?.writeText(number).then(() => true, () => false);
    setCopied(done ? number : null);
  };

  return (
    <div className="plan-pay-accounts" style={{ display: "grid", gap: "0.35rem", margin: "0.6rem 0" }}>
      <dl style={{ margin: 0, display: "grid", gap: "0.35rem" }}>
        {wallets.map(({ name, number, holder }) => (
          <div key={name} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: "0.6rem" }}>
            <dt style={{ minWidth: "3.6rem" }}>{name}</dt>
            <dd style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <strong style={{ fontSize: "1rem", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{formatPhone(number)}</strong>
              <button type="button" className="btn btn-ghost btn-sm" style={{ width: "auto", minHeight: 44 }} onClick={() => void copy(number)} aria-label={`Copiar o número ${name}`}>
                {copied === number ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                {copied === number ? "Copiado" : "Copiar"}
              </button>
            </dd>
            {!oneHolder && <dd style={{ margin: 0, flexBasis: "100%", minWidth: 0, overflowWrap: "anywhere" }}>Em nome de <strong>{holder}</strong></dd>}
          </div>
        ))}
      </dl>
      {oneHolder && <p style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}>Em nome de <strong>{oneHolder}</strong></p>}
      <span role="status" className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{copied ? "Número copiado" : ""}</span>
    </div>
  );
}
