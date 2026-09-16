"use client";
import React, { useState } from "react";
import { Gift, Plus, Trash2, Check } from "lucide-react";
import { useSettingsContext } from "../SettingsContext";
import { useToast } from "@/components/ui/Toast";
import SectionToggle from "@/components/dashboard/SectionToggle";
import type { RegistryItem, RegistryAccount } from "@/lib/invitations";

const MOZ_BANKS = ['BIM', 'Standard Bank', 'BCI', 'Socremo', 'FNB', 'Moza Banco', 'Absa', 'Nedbank', 'Access Bank'];

export default function SettingsRegistryPage() {
  const {
    inv,
    updateInv,
    setConfirmModal,
  } = useSettingsContext();

  const { success, error } = useToast();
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

  const handleUnclaimItem = async (i: number) => {
    const item = inv.registryItems[i];
    if (!item) return;
    setConfirmModal({
      show: true,
      title: "Anular Reserva?",
      description: `Tem a certeza que deseja anular a reserva do item "${item.name}"? O item voltará a ficar disponível para outros convidados.`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/invitations/${inv.id}/registry/claim`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ itemId: item.id, action: "unclaim" })
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            error(data.error || "Erro ao anular reserva.");
            return;
          }
          // Update local state to reflect the unclaim
          const next = inv.registryItems.map((it, idx) => {
            if (idx !== i) return it;
            const { claimed, claimedBy, ...rest } = it;
            void claimed;
            void claimedBy;
            return rest;
          });
          updateInv({ registryItems: next });
          success("Reserva anulada com sucesso!");
        } catch {
          error("Erro ao anular reserva.");
        }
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
          {/* Termómetro do Lar */}
          {(() => {
            const totalItems = inv.registryItems?.length || 0;
            const claimedCount = inv.registryItems?.filter(item => item.claimed).length || 0;
            const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;

            const getHouseMessage = (rate: number) => {
              if (totalItems === 0) return "Adicione itens à sua lista de presentes para os seus convidados poderem escolher! 🎁";
              if (rate === 0) return "A vossa casa nova está à espera das primeiras mobílias! 🏠";
              if (rate < 30) return "Alguns presentes a caminho! A cozinha já está a ficar equipada. 🍳";
              if (rate < 60) return "Mais de metade dos presentes reservados! A vossa casa já tem muito conforto! 🛋️";
              if (rate < 90) return "A vossa casa nova está quase totalmente decorada! Falta muito pouco! 📺";
              return "Lar doce lar totalmente equipado! Prontos para começar esta nova vida! 🏡✨";
            };

            return (
              <div style={{
                background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
                backdropFilter: "blur(24px)",
                WebkitBackdropFilter: "blur(24px)",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.5rem",
                padding: "1.5rem 2rem",
                display: "flex",
                alignItems: "center",
                gap: "2rem",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.03)",
                flexWrap: "wrap",
                marginBottom: "1.5rem"
              }}>
                {/* Interactive House SVG */}
                <div style={{ position: "relative", width: "90px", height: "90px", flexShrink: 0, margin: "0 auto" }}>
                  <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%" }}>
                    <path
                      d="M10,45 L50,10 L90,45 L80,45 L80,90 L20,90 L20,45 Z"
                      fill="none"
                      stroke="hsl(var(--border))"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect x="42" y="68" width="16" height="22" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                    <rect x="30" y="42" width="12" height="12" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                    <rect x="58" y="42" width="12" height="12" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />

                    <g clipPath="url(#house-clip)">
                      <rect
                        x="0"
                        y={100 - (claimRate * 0.9)}
                        width="100"
                        height="100"
                        fill="url(#house-gold-gradient)"
                        style={{ transition: "y 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
                      />
                    </g>
                    <defs>
                      <clipPath id="house-clip">
                        <path d="M10,45 L50,10 L90,45 L80,45 L80,90 L20,90 L20,45 Z" />
                      </clipPath>
                      <linearGradient id="house-gold-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#b45309" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div style={{
                    position: "absolute",
                    bottom: "0px",
                    right: "-10px",
                    background: "hsl(var(--p))",
                    color: "white",
                    padding: "0.2rem 0.45rem",
                    borderRadius: "0.5rem",
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    boxShadow: "0 4px 10px hsl(var(--p)/0.2)"
                  }}>
                    {claimRate}%
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: "250px" }}>
                  <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "hsl(var(--p))", letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
                    Termómetro do Lar 🏡
                  </span>
                  <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                    {claimedCount} de {totalItems} Presentes Reservados
                  </h4>
                  <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, marginTop: "0.5rem" }}>
                    {getHouseMessage(claimRate)}
                  </p>
                </div>
              </div>
            );
          })()}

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
                    {item.claimed && (
                      <div style={{
                        background: "hsl(145 60% 50% / 0.08)",
                        border: "1px solid hsl(145 60% 50% / 0.15)",
                        borderRadius: "1rem",
                        padding: "1rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.5rem"
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "hsl(145 60% 40%)", fontWeight: 700, fontSize: "0.85rem" }}>
                          <Check size={16} /> Reservado
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg))" }}>
                          Por: <strong>{item.claimedBy || "Convidado Anónimo"}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUnclaimItem(i)}
                          style={{
                            marginTop: "0.25rem",
                            padding: "0.4rem 0.8rem",
                            borderRadius: "0.5rem",
                            background: "hsl(var(--bg))",
                            border: "1px solid hsl(var(--border))",
                            color: "hsl(var(--fg2))",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            cursor: "pointer",
                            alignSelf: "flex-start"
                          }}
                        >
                          Anular Reserva
                        </button>
                      </div>
                    )}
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
