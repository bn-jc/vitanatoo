"use client";
import React, { useState } from "react";
import { Gift, Plus, Trash2 } from "lucide-react";
import { useSettingsContext } from "../SettingsContext";
import SectionToggle from "@/components/dashboard/SectionToggle";
import type { RegistryItem, RegistryAccount } from "@/lib/invitations";

const MOZ_BANKS = ['BIM', 'Standard Bank', 'BCI', 'Socremo', 'FNB', 'Moza Banco', 'Absa', 'Nedbank', 'Access Bank'];

export default function SettingsRegistryPage() {
  const {
    inv,
    updateInv,
    setConfirmModal,
  } = useSettingsContext();

  const [customBanks, setCustomBanks] = useState<Record<string, boolean>>({});

  if (!inv) return null;

  const removeRegistryAccount = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Conta Bancária",
      description: "Tem a certeza que deseja remover esta conta para presentes?",
      onConfirm: () => {
        const next = inv.registryAccounts.filter((_, idx) => idx !== i);
        updateInv({ registryAccounts: next });
      }
    });
  };

  const removeRegistryItem = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Item de Presente",
      description: "Tem a certeza que deseja remover este item da lista de presentes?",
      onConfirm: () => {
        const next = inv.registryItems.filter((_, idx) => idx !== i);
        updateInv({ registryItems: next });
      }
    });
  };

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <SectionToggle
        icon={<Gift size={20} />}
        title="Lista de Presentes"
        desc="Ative para mostrar a lista de presentes e contas de contribuição."
        enabled={!!inv.showRegistry}
        onToggle={v => updateInv({ showRegistry: v })}
      />

      {inv.showRegistry && (
        <>
          {/* Reveal date */}
          <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
            <div className="field">
              <label className="label">Data de Revelação</label>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <input
                  type="date"
                  className="input"
                  style={{ flex: 1 }}
                  value={inv.registryRevealDate?.split('T')[0] || ""}
                  onChange={e => updateInv({ registryRevealDate: e.target.value })}
                />
                {inv.registryRevealDate && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "0.6rem 1rem", fontSize: "0.8rem", color: "hsl(var(--error))", flexShrink: 0 }}
                    onClick={() => updateInv({ registryRevealDate: "" })}
                    title="Remover data — a lista ficará visível imediatamente"
                  >
                    Remover data
                  </button>
                )}
              </div>
              <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                {inv.registryRevealDate
                  ? `Até ${new Date(inv.registryRevealDate).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}, os convidados verão apenas uma mensagem a indicar esta data.`
                  : "Opcional. Sem data definida, a lista fica visível assim que guardar."}
              </p>
            </div>
          </div>

          {/* Accounts */}
          <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem" }}>Contas para Contribuição (M-Pesa, e-Mola, Banco)</h3>
              <button type="button" className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
                const newAcc: RegistryAccount = { id: Math.random().toString(), type: 'MPESA', accountHolder: '', accountNumber: '' };
                updateInv({ registryAccounts: [...inv.registryAccounts, newAcc] });
              }}>
                <Plus size={14} /> <span className="hide-mobile">Adicionar Conta</span>
              </button>
            </div>
            <div style={{ display: "grid", gap: "1rem" }}>
              {inv.registryAccounts.map((acc, i) => {
                const isCustom = customBanks[acc.id] || (acc.bankName && !MOZ_BANKS.includes(acc.bankName));
                const selectValue = isCustom ? 'OUTRO' : (acc.bankName || '');
                return (
                  <div key={acc.id} className={`registry-account-grid ${acc.type === 'IBAN' ? 'has-bank' : ''}`}>
                    <div className="field">
                      <label className="label">Tipo</label>
                      <select className="input input-plain" value={acc.type} onChange={e => {
                        const next = [...inv.registryAccounts];
                        next[i].type = e.target.value as RegistryAccount["type"];
                        updateInv({ registryAccounts: next });
                      }}>
                        <option value="MPESA">M-Pesa</option>
                        <option value="EMOLA">e-Mola</option>
                        <option value="MKESH">M-Kesh</option>
                        <option value="IBAN">Banco</option>
                        <option value="OTHER">Outro</option>
                      </select>
                    </div>
                    {acc.type === 'IBAN' && (
                      <div className="field">
                        <label className="label">Banco</label>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          <select
                            className="input input-plain"
                            value={selectValue}
                            onChange={e => {
                              const val = e.target.value;
                              const next = [...inv.registryAccounts];
                              if (val === 'OUTRO') {
                                setCustomBanks(prev => ({ ...prev, [acc.id]: true }));
                                next[i].bankName = '';
                              } else {
                                setCustomBanks(prev => ({ ...prev, [acc.id]: false }));
                                next[i].bankName = val;
                              }
                              updateInv({ registryAccounts: next });
                            }}
                          >
                            <option value="">Selecionar Banco...</option>
                            {MOZ_BANKS.map(b => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                            <option value="OUTRO">Outro (especificar)</option>
                          </select>
                          {isCustom && (
                            <input
                              type="text"
                              className="input input-plain"
                              placeholder="Nome do Banco"
                              value={acc.bankName || ''}
                              onChange={e => {
                                const next = [...inv.registryAccounts];
                                next[i].bankName = e.target.value;
                                updateInv({ registryAccounts: next });
                              }}
                            />
                          )}
                        </div>
                      </div>
                    )}
                    <div className="field">
                      <label className="label">Titular</label>
                      <input type="text" className="input input-plain" placeholder="Nome na conta" value={acc.accountHolder} onChange={e => {
                        const next = [...inv.registryAccounts];
                        next[i].accountHolder = e.target.value;
                        updateInv({ registryAccounts: next });
                      }} />
                    </div>
                    <div className="field">
                      <label className="label">Conta / NIB / IBAN</label>
                      <input type="text" className="input input-plain" placeholder="Número de conta, NIB ou IBAN" value={acc.accountNumber} onChange={e => {
                        const next = [...inv.registryAccounts];
                        next[i].accountNumber = e.target.value;
                        updateInv({ registryAccounts: next });
                      }} />
                    </div>
                    <button type="button" className="registry-account-delete-btn" onClick={() => removeRegistryAccount(i)} style={{ padding: "0.75rem", color: "hsl(var(--error))", background: "none", border: "none", cursor: "pointer" }}><Trash2 size={18} /></button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Items */}
          <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem" }}>Lista de Itens Desejados</h3>
              <button type="button" className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
                const newItem: RegistryItem = { id: Math.random().toString(), name: '' };
                updateInv({ registryItems: [...inv.registryItems, newItem] });
              }}>
                <Plus size={14} /> <span className="hide-mobile">Adicionar Item</span>
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
              {inv.registryItems.map((item, i) => (
                <div key={item.id} style={{ background: "hsl(var(--card2))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div className="field">
                      <label className="label">Nome do Item</label>
                      <input type="text" className="input input-plain" placeholder="Ex: Jogo de Jantar" value={item.name} onChange={e => {
                        const next = [...inv.registryItems];
                        next[i].name = e.target.value;
                        updateInv({ registryItems: next });
                      }} />
                    </div>
                    <div className="field">
                      <label className="label">Link (Opcional)</label>
                      <input type="text" className="input input-plain" placeholder="https://..." value={item.link || ""} onChange={e => {
                        const next = [...inv.registryItems];
                        next[i].link = e.target.value;
                        updateInv({ registryItems: next });
                      }} />
                    </div>
                  </div>
                  <button type="button" onClick={() => removeRegistryItem(i)} className="btn btn-ghost" style={{ color: "hsl(var(--error))", alignSelf: "flex-end" }}><Trash2 size={16} /> Remover</button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
