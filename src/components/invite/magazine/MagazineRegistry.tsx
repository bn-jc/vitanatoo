"use client";
import React from "react";
import CopyNumberButton from "../CopyNumberButton";
import { giftLink } from "@/lib/registry-entries";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

/** The accounts and gift ideas as ruled listings, in place of cards. */
export default function MagazineRegistry({ items, accounts, c, f, accountName }: {
  items: Invitation["registryItems"];
  accounts: Invitation["registryAccounts"];
  c: InviteColors;
  f: InviteFonts;
  accountName: (account: Invitation["registryAccounts"][number]) => string;
}) {
  const rule = `1px solid ${c.text}30`;
  const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "1rem 0", borderTop: rule };
  const intro: React.CSSProperties = { margin: "0 0 1.25rem", color: c.text, fontSize: "1.1rem", lineHeight: 1.5 };
  return (
    <>
      {accounts.length > 0 && (
        <div>
          <p style={intro}>Para quem deseja presentear com uma contribuição direta:</p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, borderBottom: rule }}>
            {accounts.map((acc) => (
              <li key={acc.id} style={{ ...row, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <div style={{ color: c.primary, fontWeight: 600 }}>{accountName(acc)}</div>
                  <div id={`account-${acc.id}`} style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.6rem", lineHeight: 1.3, fontVariantNumeric: "lining-nums" }}>{acc.accountNumber}</div>
                  <div style={{ color: c.muted, fontSize: "0.95rem" }}>{acc.accountHolder}</div>
                </div>
                <CopyNumberButton number={acc.accountNumber} numberId={`account-${acc.id}`} c={c} square />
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
                {item.link?.trim() && <a className="mag-link" href={giftLink(item.link)} target="_blank" rel="noopener noreferrer" style={{ color: c.primary, flexShrink: 0 }}>Ver loja</a>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
