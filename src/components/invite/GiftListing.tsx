"use client";
import React from "react";
import { ArrowUpRight } from "lucide-react";
import CopyNumberButton from "./CopyNumberButton";
import { giftLink } from "@/lib/registry-entries";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

/**
 * The gift ideas and accounts as one printed-style list (Invitation.giftsFirst),
 * in place of a card for each: every gift has the same icon, so the cards said
 * nothing and took a phone screen for every three.
 */
export default function GiftListing({ items, accounts, c, f, birthday, accountName }: {
  items: Invitation["registryItems"];
  accounts: Invitation["registryAccounts"];
  c: InviteColors;
  f: InviteFonts;
  birthday: boolean;
  accountName: (account: Invitation["registryAccounts"][number]) => string;
}) {
  // With a shop link on any of them the names line up on the left; otherwise centred, like a menu.
  const linked = items.some((item) => item.link?.trim());
  const line = `1px solid ${c.primary}30`;
  const list: React.CSSProperties = { listStyle: "none", margin: 0, padding: 0 };
  const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem 1rem", padding: "1.1rem 0" };
  const wide: React.CSSProperties = { width: "100%", maxWidth: 560, margin: "0 auto", boxSizing: "border-box" };

  return (
    <>
      {items.length > 0 && (
        <div style={wide}>
          <p style={{ color: c.muted, textAlign: "center", fontSize: "1.05rem", lineHeight: 1.6, margin: "0 0 1.75rem" }}>
            {birthday ? "Algumas ideias de presente." : "Algumas ideias para o nosso novo lar."}
          </p>
          <ul style={{ ...list, borderTop: line }}>
            {items.map((item) => {
              const link = item.link?.trim();
              return (
                <li key={item.id} style={{ ...row, borderBottom: line, justifyContent: linked ? "space-between" : "center", textAlign: linked ? "left" : "center" }}>
                  <span style={{ minWidth: 0, fontFamily: `'${f.heading}', serif`, fontSize: "1.2rem", lineHeight: 1.35, color: c.text, overflowWrap: "anywhere" }}>{item.name}</span>
                  {link && (
                    <a
                      href={giftLink(link)} target="_blank" rel="noopener noreferrer"
                      // Starts with the words on it, so voice control finds it by them.
                      aria-label={`Ver loja: ${item.name}`}
                      style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "0.35rem", minHeight: 44, padding: "0 1.1rem", borderRadius: 999, border: `1px solid ${c.primary}80`, color: c.primary, fontSize: "0.95rem", fontWeight: 700, textDecoration: "none" }}
                    >
                      Ver loja <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {accounts.length > 0 && (
        <div style={{ ...wide, padding: "1.75rem 1.5rem 0.5rem", borderRadius: "1.5rem", background: c.card, border: `1px solid ${c.primary}20` }}>
          <h3 style={{ margin: "0 0 0.5rem", textAlign: "center", fontFamily: `'${f.heading}', serif`, fontSize: "1.35rem", fontWeight: 600, lineHeight: 1.3, color: c.text }}>Para contribuir</h3>
          <ul style={list}>
            {accounts.map((acc, i) => (
              <li key={acc.id} style={{ ...row, flexWrap: "wrap", borderTop: i > 0 ? line : undefined }}>
                <div style={{ minWidth: 0, textAlign: "left" }}>
                  <div style={{ color: c.primary, fontSize: "0.9rem", fontWeight: 700 }}>{accountName(acc)}</div>
                  <div id={`account-${acc.id}`} style={{ margin: "0.15rem 0", color: c.text, fontSize: "1.2rem", fontWeight: 700, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{acc.accountNumber}</div>
                  <div style={{ color: c.muted, fontSize: "0.9rem" }}>{acc.accountHolder}</div>
                </div>
                <CopyNumberButton number={acc.accountNumber} numberId={`account-${acc.id}`} c={c} inRow />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
