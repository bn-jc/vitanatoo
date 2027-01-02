"use client";
import React, { useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Gift, Plus, Trash2 } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import RevealDateField from "./RevealDateField";
import type { RegistryItem, RegistryAccount } from "@/lib/invitations";
import { formatDate } from "@/lib/date-utils";
import { REGISTRY_STORE_MAX_LENGTH } from "@/lib/invite-options";
import { isBlankAccount, isBlankGift, showsRegistrySection } from "@/lib/registry-entries";
import { isBirthday } from "@/lib/invitation-types";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import Toggle from "@/components/ui/Toggle";
import RichTextArea from "@/components/ui/RichTextArea";
import { inviteTextColours } from "../inviteTextColours";

const MOZ_BANKS = ["BIM", "Standard Bank", "BCI", "Socremo", "FNB", "Moza Banco", "Absa", "Nedbank", "Access Bank"];

/** Drawn before the focus (flushSync), all inside the tap: iPhones only open the keyboard for a focus made during one. */
function goToField(id: string, draw?: () => void) {
  if (draw) flushSync(draw);
  const field = document.getElementById(id);
  field?.focus({ preventScroll: true });
  field?.scrollIntoView?.({ block: "center" });
}

/** "Lista de Presentes": heading, when it shows, accounts for contributions and wished-for items. */
export default function RegistrySettings() {
  const { inv, updateInv, setConfirmModal } = useSettingsContext();
  const { mode } = useInstance();
  const [customBanks, setCustomBanks] = useState<Record<string, boolean>>({});
  if (!inv) return null;
  const birthday = isBirthday(inv);
  // Only a wedding has the gift-list WhatsApp message (registryListTemplate), and Vitana sends none on the free plan.
  const hasMessage = !birthday && !isFreeEvent(mode, inv);

  const accounts = inv.registryAccounts || [];
  const items = inv.registryItems || [];
  const setAccount = (i: number, patch: Partial<RegistryAccount>) =>
    updateInv({ registryAccounts: accounts.map((a, idx) => (idx === i ? { ...a, ...patch } : a)) });
  const setItem = (i: number, patch: Partial<RegistryItem>) =>
    updateInv({ registryItems: items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) });

  // Adding goes to the new one, or to one still blank, so tapping again never leaves blanks behind.
  const addAccount = () => {
    const blank = accounts.find(isBlankAccount);
    if (blank) return goToField(`registry-acc-${blank.id}-tipo`);
    const acc: RegistryAccount = { id: Math.random().toString(), type: "MPESA", accountHolder: "", accountNumber: "" };
    goToField(`registry-acc-${acc.id}-tipo`, () => updateInv({ registryAccounts: [...accounts, acc] }));
  };
  const addItem = () => {
    const blank = items.find(isBlankGift);
    if (blank) return goToField(`registry-item-${blank.id}-presente`);
    const item: RegistryItem = { id: Math.random().toString(), name: "" };
    goToField(`registry-item-${item.id}-presente`, () => updateInv({ registryItems: [...items, item] }));
  };

  const summary = [
    accounts.length && `${accounts.length} ${accounts.length === 1 ? "conta" : "contas"}`,
    items.length && `${items.length} ${items.length === 1 ? "presente" : "presentes"}`,
    inv.registryRevealDate && `visível a partir de ${formatDate(inv.registryRevealDate)}`,
  ].filter(Boolean).join(" · ") || "Contas para contribuições (M-Pesa, e-Mola, banco) e presentes desejados.";

  return (
    <SettingsSection
      id="registry" icon={<Gift size={18} />} title="Lista de Presentes" fillWhenAsked previewTarget="registry"
      summary={summary} enabled={!!inv.showRegistry} onToggle={(v) => updateInv({ showRegistry: v })}
    >
      {!!inv.showRegistry && !showsRegistrySection(inv) && <p className="settings-hint" style={{ margin: 0 }}>Aparece no convite quando tiver uma loja, uma conta ou um presente.</p>}
      <SectionHeadingField value={inv.registryTitle} placeholder="Lista de Presentes" onChange={(v) => updateInv({ registryTitle: v })} />

      <div className="settings-option-row">
        <div>
          <label className="label">Lista antes das felicitações</label>
          <p className="settings-hint" style={{ margin: 0 }}>Os presentes aparecem antes das mensagens dos convidados, numa lista simples em vez de um cartão para cada um.</p>
        </div>
        <Toggle label="Lista antes das felicitações" enabled={!!inv.giftsFirst} onToggle={(v) => updateInv({ giftsFirst: v })} />
      </div>

      <div className="field">
        <label htmlFor="registry-settings-loja" className="label">Loja da lista (opcional)</label>
        <input id="registry-settings-loja" type="text" className="input input-plain" maxLength={REGISTRY_STORE_MAX_LENGTH} placeholder="Ex: Casa das Loiças" value={inv.registryStore || ""} onChange={(e) => updateInv({ registryStore: e.target.value })} />
        {inv.registryStore?.trim() ? (
          <p className="settings-hint">
            {hasMessage ? "No convite e no WhatsApp" : "No convite"}, os convidados vão ler: «…já se encontra disponível na <strong style={{ color: "hsl(var(--fg))" }}>{inv.registryStore.trim()}</strong>, em nome {birthday ? "de quem convida" : "dos noivos"}.»
          </p>
        ) : (
          <p className="settings-hint">Se a vossa lista está numa loja: aparece no convite, na secção da lista{hasMessage ? ", e na mensagem de WhatsApp" : ""}. Escreva o nome como fica bem depois de «na», por exemplo «Casa das Loiças».</p>
        )}
        {hasMessage && <p className="settings-hint">
          Para avisar os convidados por WhatsApp: <Link href={`/dashboard/${inv.id}/guests?section=broadcast`} style={{ color: "hsl(var(--p))", fontWeight: 600 }}>Mensagens › Enviar</Link>, no cartão «Lista de presentes».
        </p>}
      </div>

      <div className="field">
        <p className="label" style={{ margin: "0 0 0.6rem" }}>Contas para contribuição</p>
        <div style={{ display: "grid", gap: "1rem" }}>
          {accounts.map((acc, i) => {
            const isCustom = customBanks[acc.id] || (acc.bankName && !MOZ_BANKS.includes(acc.bankName));
            return (
              <div key={acc.id} className={`registry-account-grid ${acc.type === "IBAN" ? "has-bank" : ""}`}>
                <div className="field">
                  <label htmlFor={`registry-acc-${acc.id}-tipo`} className="label">Tipo</label>
                  <select id={`registry-acc-${acc.id}-tipo`} className="input input-plain" value={acc.type} onChange={(e) => setAccount(i, { type: e.target.value as RegistryAccount["type"] })}>
                    <option value="MPESA">M-Pesa</option>
                    <option value="EMOLA">e-Mola</option>
                    <option value="MKESH">M-Kesh</option>
                    <option value="IBAN">Banco</option>
                    <option value="OTHER">Outro</option>
                  </select>
                </div>
                {acc.type === "IBAN" && (
                  <div className="field">
                    <label htmlFor={`registry-acc-${acc.id}-banco`} className="label">Banco</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      <select id={`registry-acc-${acc.id}-banco`} className="input input-plain" value={isCustom ? "OUTRO" : acc.bankName || ""} onChange={(e) => {
                        const val = e.target.value;
                        setCustomBanks((p) => ({ ...p, [acc.id]: val === "OUTRO" }));
                        setAccount(i, { bankName: val === "OUTRO" ? "" : val });
                      }}>
                        <option value="">Selecionar Banco...</option>
                        {MOZ_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                        <option value="OUTRO">Outro (especificar)</option>
                      </select>
                      {isCustom && (
                        <input type="text" className="input input-plain" placeholder="Nome do Banco" value={acc.bankName || ""} onChange={(e) => setAccount(i, { bankName: e.target.value })} />
                      )}
                    </div>
                  </div>
                )}
                <div className="field">
                  <label htmlFor={`registry-acc-${acc.id}-titular`} className="label">Titular</label>
                  <input id={`registry-acc-${acc.id}-titular`} type="text" className="input input-plain" placeholder="Nome na conta" value={acc.accountHolder} onChange={(e) => setAccount(i, { accountHolder: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`registry-acc-${acc.id}-conta-nib-iban`} className="label">Conta / NIB / IBAN</label>
                  <input id={`registry-acc-${acc.id}-conta-nib-iban`} type="text" className="input input-plain" placeholder="Número de conta, NIB ou IBAN" value={acc.accountNumber} onChange={(e) => setAccount(i, { accountNumber: e.target.value })} />
                </div>
                <button type="button" className="registry-account-delete-btn" aria-label="Remover conta" title="Remover conta" onClick={() => setConfirmModal({
                  show: true, title: "Remover Conta Bancária", description: "Tem a certeza que deseja remover esta conta para presentes?",
                  onConfirm: () => updateInv({ registryAccounts: accounts.filter((_, idx) => idx !== i) }),
                })} style={{ padding: "0.75rem", color: "hsl(var(--error))", background: "none", border: "none", cursor: "pointer" }}>
                  <Trash2 size={18} />
                </button>
              </div>
            );
          })}
          {accounts.length === 0 && <p className="settings-hint" style={{ margin: 0 }}>Ainda sem contas.</p>}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: "0.75rem" }} onClick={addAccount}>
          <Plus size={14} /> Adicionar conta
        </button>
      </div>

      <div className="field">
        <p className="label" style={{ margin: "0 0 0.6rem" }}>Presentes desejados</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))", gap: "1rem" }}>
          {items.map((item, i) => (
            <div key={item.id} style={{ background: "hsl(var(--card2))", padding: "1.1rem", borderRadius: "1.25rem", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div className="field">
                <label htmlFor={`registry-item-${item.id}-presente`} className="label">Presente</label>
                <input id={`registry-item-${item.id}-presente`} type="text" className="input input-plain" placeholder="Ex: Jogo de Jantar" value={item.name} onChange={(e) => setItem(i, { name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={`registry-item-${item.id}-link-opcional`} className="label">Link (opcional)</label>
                <input id={`registry-item-${item.id}-link-opcional`} type="text" className="input input-plain" placeholder="https://..." value={item.link || ""} onChange={(e) => setItem(i, { link: e.target.value })} />
              </div>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: "hsl(var(--error))", alignSelf: "flex-end" }} onClick={() => setConfirmModal({
                show: true, title: "Remover Item de Presente", description: "Tem a certeza que deseja remover este item da lista de presentes?",
                onConfirm: () => updateInv({ registryItems: items.filter((_, idx) => idx !== i) }),
              })}>
                <Trash2 size={14} /> Remover
              </button>
            </div>
          ))}
          {items.length === 0 && <p className="settings-hint" style={{ margin: 0 }}>Ainda sem presentes.</p>}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: "0.75rem" }} onClick={addItem}>
          <Plus size={14} /> Adicionar presente
        </button>
      </div>

      <RevealDateField
        value={inv.registryRevealDate}
        onChange={(v) => updateInv({ registryRevealDate: v })}
        laterText={(d) => `Até ${d}, os convidados verão apenas uma mensagem a indicar esta data.`}
        nowText="Opcional. Sem data, a lista fica visível desde já."
        clearTitle="Remover data — a lista ficará visível imediatamente"
      />
      {inv.registryRevealDate && (
        <div className="field">
          <label htmlFor="registry-settings-nota-ate-la-opcional" className="label">Nota até lá (opcional)</label>
          <RichTextArea colors={inviteTextColours(inv)} id="registry-settings-nota-ate-la-opcional" className="input" rows={3} style={{ borderRadius: "1rem", width: "100%", resize: "vertical" }} placeholder={`Ex: Para quem preferir, também aceitamos presentes no dia da ${birthday ? "festa" : "cerimónia"}.`} value={inv.registryRevealNote || ""} onChange={(v) => updateInv({ registryRevealNote: v })} />
          <p className="settings-hint">Aparece por baixo de «{birthday ? "Quem convida partilhará" : "Os noivos partilharão"} a lista de presentes a partir do dia…» até à data.</p>
        </div>
      )}
    </SettingsSection>
  );
}
