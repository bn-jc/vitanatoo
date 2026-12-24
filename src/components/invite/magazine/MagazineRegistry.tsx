"use client";
import React from "react";
import { Copy } from "lucide-react";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

/** The accounts and gift ideas as ruled listings, in place of cards. */
export default function MagazineRegistry({ inv, c, f, accountName, onCopy }: {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  accountName: (account: Invitation["registryAccounts"][number]) => string;
  onCopy: (accountNumber: string) => void;
}) {
  const rule = `1px solid ${c.text}30`;
  const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "1rem 0", borderTop: rule };
  const intro: React.CSSProperties = { margin: "0 0 1.25rem", color: c.text, fontSize: "1.1rem", lineHeight: 1.5 };
  const items = inv.registryItems ?? [];
  const accounts = inv.registryAccounts ?? [];
  return (
    <>
      {accounts.length > 0 && (
        <div>
          <p style={intro}>Para quem deseja presentear com uma contribuição direta:</p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, borderBottom: rule }}>
            {accounts.map((acc) => (
              <li key={acc.id} style={row}>
                <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <div style={{ color: c.primary, fontWeight: 600 }}>{accountName(acc)}</div>
                  <div style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.6rem", lineHeight: 1.3, fontVariantNumeric: "lining-nums" }}>{acc.accountNumber}</div>
                  <div style={{ color: c.muted, fontSize: "0.95rem" }}>{acc.accountHolder}</div>
                </div>
                <button type="button" aria-label={`Copiar o número ${acc.accountNumber}`} onClick={() => onCopy(acc.accountNumber)} style={{ width: 44, height: 44, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: `1px solid ${c.primary}`, color: c.primary, cursor: "pointer", touchAction: "manipulation" }}>
                  <Copy size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {items.length > 0 && (
        <div>
          <p style={intro}>Alguns itens que gostaríamos para o nosso novo lar:</p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, borderBottom: rule }}>
            {items.map((item) => (
              <li key={item.id} style={row}>
                <span style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.35rem", lineHeight: 1.3, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}</span>
                {item.link && <a className="mag-link" href={item.link} target="_blank" rel="noopener noreferrer" style={{ color: c.primary, flexShrink: 0 }}>Ver loja</a>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
