"use client";
import React from 'react';
import { Gift, Clock, Store } from "lucide-react";
import SectionTitle from "./SectionTitle";
import { useInviteLayout } from "./InviteLayoutContext";
import MagazineRegistry from "./magazine/MagazineRegistry";
import GiftListing from "./GiftListing";
import { type Invitation, type InviteColors, type InviteFonts } from "@/lib/invitations";
import CopyNumberButton from "./CopyNumberButton";
import { isRegistryRevealed } from "@/lib/registry-reveal";
import { giftLink, isBlankAccount, isBlankGift } from "@/lib/registry-entries";
import { formatDate } from "@/lib/date-utils";
import { invitationNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import { renderFormattedText } from "@/lib/richText";

interface RegistryProps {
  inv: Invitation;
  colors: InviteColors;
  fonts: InviteFonts;
  title?: string;
}

const typeLabels: Record<string, string> = {
  MPESA: 'M-Pesa',
  EMOLA: 'e-Mola',
  MKESH: 'M-Kesh'
};

export default function Registry({ inv, colors, fonts, title = "Lista de Presentes" }: RegistryProps) {

  const c = colors;
  const magazine = useInviteLayout() === "magazine";
  // New invitations list the gifts; older ones keep a card for each.
  const listed = !magazine && !!inv.giftsFirst;
  const accountName = (acc: Invitation["registryAccounts"][number]) =>
    acc.type === 'IBAN' ? (acc.bankName || "Transferência Bancária") : (typeLabels[acc.type] || acc.type);

  const items = (inv.registryItems || []).filter((item) => !isBlankGift(item));
  const accounts = (inv.registryAccounts || []).filter((account) => !isBlankAccount(account));
  // The shop holding the gift list (Settings > Lista de Presentes), named in
  // the gift-list WhatsApp too; shown only once the couple has set one.
  const store = inv.registryStore?.trim();
  // A new spot, so its own order is bride first; "Ordem dos nomes" wins when set.
  const couple = invitationNames(inv, "bride-first");
  // A birthday's list is in the name of whoever invites, never "dos noivos".
  const birthday = isBirthday(inv);

  if (!isRegistryRevealed(inv)) {
    return (
      <section style={{ width: "100%", maxWidth: 800 }}>
        {title && title.trim() !== "" && (
          <SectionTitle title={title} colors={c} fonts={fonts} />
        )}
        <div style={{ background: c.card, padding: "2rem", borderRadius: "2rem", border: `1px solid ${c.primary}15`, textAlign: "center", maxWidth: 480, margin: "0 auto" }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: `${c.primary}10`, color: c.primary, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
            <Clock size={24} />
          </div>
          <p style={{ color: c.muted, margin: 0, lineHeight: 1.6 }}>
            {birthday ? "Quem convida partilhará" : "Os noivos partilharão"} a lista de presentes a partir do dia{" "}
            <strong style={{ color: c.text }}>{formatDate(inv.registryRevealDate)}</strong>.
          </p>
          {inv.registryRevealNote?.trim() && (
            <p style={{ color: c.muted, margin: "0.75rem 0 0", lineHeight: 1.6, whiteSpace: "pre-line" }}>{renderFormattedText(inv.registryRevealNote.trim(), "story", c)}</p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section style={{ width: "100%", maxWidth: 800 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={c} fonts={fonts} />
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>

        {/* The shop */}
        {store && (
          <div style={{ background: c.card, padding: "2rem", borderRadius: "2rem", border: `1px solid ${c.primary}15`, textAlign: "center", maxWidth: 520, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
            <div style={{ width: 60, height: 60, borderRadius: "50%", background: `${c.primary}10`, color: c.primary, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
              <Store size={24} />
            </div>
            <p style={{ color: c.text, margin: 0, lineHeight: 1.6, fontSize: "1.05rem" }}>
              A nossa lista de presentes encontra-se na <strong style={{ overflowWrap: "anywhere" }}>{store}</strong>.
            </p>
            <p style={{ color: c.muted, margin: "0.75rem 0 0", lineHeight: 1.6 }}>
              Dirija-se à loja e peça a lista em nome {birthday ? (couple ? <>de <strong style={{ color: c.text, overflowWrap: "anywhere" }}>{couple}</strong></> : "de quem convida") : <>dos noivos{couple ? <>, <strong style={{ color: c.text, overflowWrap: "anywhere" }}>{couple}</strong></> : null}</>}.
            </p>
          </div>
        )}

        {magazine && <MagazineRegistry items={items} accounts={accounts} c={c} f={fonts} accountName={accountName} />}

        {listed && <GiftListing items={items} accounts={accounts} c={c} f={fonts} birthday={birthday} accountName={accountName} />}

        {/* Accounts */}
        {!magazine && !listed && accounts.length > 0 && (
          <div style={{ textAlign: "center" }}>
            <p style={{ color: c.muted, marginBottom: "2rem", fontSize: "1.1rem" }}>Para quem deseja presentear com uma contribuição direta:</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
              {accounts.map(acc => (
                <div key={acc.id} style={{ background: c.card, padding: "2rem", borderRadius: "2rem", border: `1px solid ${c.primary}15`, position: "relative" }}>
                  <div style={{ color: c.primary, fontWeight: 800, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>
                    {accountName(acc)}
                  </div>
                  <div id={`account-${acc.id}`} style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", overflowWrap: "anywhere" }}>{acc.accountNumber}</div>
                  <div style={{ color: c.muted, fontSize: "0.9rem" }}>{acc.accountHolder}</div>
                  <div style={{ marginTop: "1rem" }}>
                    <CopyNumberButton number={acc.accountNumber} numberId={`account-${acc.id}`} c={c} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Items */}
        {!magazine && !listed && items.length > 0 && (
          <div>
            <p style={{ color: c.muted, marginBottom: "2rem", fontSize: "1.1rem", textAlign: "center" }}>Alguns itens que gostaríamos para o nosso novo lar:</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
              {items.map(item => (
                <div key={item.id} style={{ background: c.card, padding: "1.5rem", borderRadius: "1.5rem", border: `1px solid ${c.primary}10`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", justifyContent: "space-between", minHeight: "170px" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
                    <div style={{ width: 60, height: 60, borderRadius: "50%", background: `${c.primary}10`, color: c.primary, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
                      <Gift size={24} />
                    </div>
                    <div style={{ fontWeight: 700, marginBottom: "1rem", color: c.text }}>{item.name}</div>
                  </div>

                  {item.link?.trim() && (
                    <a href={giftLink(item.link)} target="_blank" rel="noopener noreferrer" style={{ padding: "0.5rem 1.25rem", borderRadius: "999px", background: "transparent", color: c.primary, border: `1px solid ${c.primary}40`, textDecoration: "none", fontSize: "0.82rem", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                      Ver Loja
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
