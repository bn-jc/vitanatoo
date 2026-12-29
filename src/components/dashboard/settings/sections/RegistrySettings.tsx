"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Gift, Plus, Trash2 } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import RevealDateField from "./RevealDateField";
import type { RegistryItem, RegistryAccount } from "@/lib/invitations";
import { formatDate } from "@/lib/date-utils";
import { REGISTRY_STORE_MAX_LENGTH } from "@/lib/invite-options";
import RichTextArea from "@/components/ui/RichTextArea";
import { inviteTextColours } from "../inviteTextColours";
import { isWedding } from "@/lib/invitation-types";

const MOZ_BANKS = ["BIM", "Standard Bank", "BCI", "Socremo", "FNB", "Moza Banco", "Absa", "Nedbank", "Access Bank"];

/** "Lista de Presentes": heading, when it shows, accounts for contributions and wished-for items. */
export default function RegistrySettings() {
  const { inv, updateInv, setConfirmModal } = useSettingsContext();
  const [customBanks, setCustomBanks] = useState<Record<string, boolean>>({});
  if (!inv) return null;

  const accounts = inv.registryAccounts || [];
  const items = inv.registryItems || [];
  const setAccount = (i: number, patch: Partial<RegistryAccount>) =>
    updateInv({ registryAccounts: accounts.map((a, idx) => (idx === i ? { ...a, ...patch } : a)) });
  const setItem = (i: number, patch: Partial<RegistryItem>) =>
    updateInv({ registryItems: items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) });

  const summary = [
    accounts.length && `${accounts.length} ${accounts.length === 1 ? "conta" : "contas"}`,
    items.length && `${items.length} ${items.length === 1 ? "presente" : "presentes"}`,
    inv.registryRevealDate && `visível a partir de ${formatDate(inv.registryRevealDate)}`,
  ].filter(Boolean).join(" · ") || "Contas para contribuições (M-Pesa, e-Mola, banco) e presentes desejados.";

  return (
    <SettingsSection
      id="registry" icon={<Gift size={18} />} title="Lista de Presentes" previewTarget="registry"
      summary={summary} enabled={!!inv.showRegistry} onToggle={(v) => updateInv({ showRegistry: v })}
    >
      <SectionHeadingField value={inv.registryTitle} placeholder="Lista de Presentes" onChange={(v) => updateInv({ registryTitle: v })} />

      <div className="field">
        <label htmlFor="registry-settings-loja" className="label">Loja da lista (opcional)</label>
        <input id="registry-settings-loja" type="text" className="input input-plain" maxLength={REGISTRY_STORE_MAX_LENGTH} placeholder="Ex: Casa das Loiças" value={inv.registryStore || ""} onChange={(e) => updateInv({ registryStore: e.target.value })} />
        {inv.registryStore?.trim() ? (
          <p className="settings-hint">
            {isWedding(inv)
              ? <>No convite e no WhatsApp, os convidados vão ler: «…já se encontra disponível na <strong style={{ color: "hsl(var(--fg))" }}>{inv.registryStore.trim()}</strong>, em nome dos noivos.»</>
              : <>No convite, os convidados vão ler: «A nossa lista de presentes encontra-se na <strong style={{ color: "hsl(var(--fg))" }}>{inv.registryStore.trim()}</strong>.»</>}
          </p>
        ) : (
          <p className="settings-hint">Se a vossa lista está numa loja: aparece no convite, na secção da lista{isWedding(inv) && ", e na mensagem de WhatsApp"}. Escreva o nome como fica bem depois de «na», por exemplo «Casa das Loiças».</p>
        )}
        {isWedding(inv) && <p className="settings-hint">
          Para avisar os convidados por WhatsApp: <Link href={`/dashboard/${inv.id}/guests?section=broadcast`} style={{ color: "hsl(var(--p))", fontWeight: 600 }}>Mensagens › Enviar</Link>, no cartão «Lista de presentes».
        </p>}
      </div>

      <div className="field">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.6rem" }}>
          <label className="label" style={{ margin: 0 }}>Contas para contribuição</label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
            const acc: RegistryAccount = { id: Math.random().toString(), type: "MPESA", accountHolder: "", accountNumber: "" };
            updateInv({ registryAccounts: [...accounts, acc] });
          }}>
            <Plus size={14} /> Adicionar conta
          </button>
        </div>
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
      </div>

      <div className="field">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.6rem" }}>
          <label className="label" style={{ margin: 0 }}>Presentes desejados</label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateInv({ registryItems: [...items, { id: Math.random().toString(), name: "" }] })}>
            <Plus size={14} /> Adicionar presente
          </button>
        </div>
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
          <RichTextArea colors={inviteTextColours(inv)} id="registry-settings-nota-ate-la-opcional" className="input" rows={3} style={{ borderRadius: "1rem", width: "100%", resize: "vertical" }} placeholder="Ex: Para quem preferir, também aceitamos presentes no dia da cerimónia." value={inv.registryRevealNote || ""} onChange={(v) => updateInv({ registryRevealNote: v })} />
          <p className="settings-hint">Aparece por baixo de «{isWedding(inv) ? "Os noivos partilharão" : "Quem convida partilhará"} a lista de presentes a partir do dia…» até à data.</p>
        </div>
      )}
    </SettingsSection>
  );
}
