"use client";
import React, { useState, useEffect } from 'react';
import { Gift, Copy, X } from "lucide-react";
import SectionTitle from "./SectionTitle";
import { type Invitation, type RegistryItem, claimRegistryItem } from "@/lib/invitations";
import { useToast } from "../ui/Toast";

interface RegistryProps {
  inv: Invitation;
  colors: any;
  fonts: any;
  title?: string;
}

export default function Registry({ inv, colors, fonts, title = "Lista de Presentes" }: RegistryProps) {
  const c = colors;
  const { success, error } = useToast();

  const [localItems, setLocalItems] = useState<RegistryItem[]>(inv.registryItems || []);
  const [claimingItem, setClaimingItem] = useState<RegistryItem | null>(null);
  const [guestName, setGuestName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setLocalItems(inv.registryItems || []);
  }, [inv.registryItems]);

  const handleConfirmClaim = async () => {
    if (!claimingItem || !guestName.trim()) return;
    setIsSubmitting(true);
    const ok = await claimRegistryItem(inv.id, claimingItem.id, guestName);
    setIsSubmitting(false);

    if (ok) {
      setLocalItems(prev => prev.map(item => {
        if (item.id === claimingItem.id) {
          return { ...item, claimed: true };
        }
        return item;
      }));
      success("Presente reservado com sucesso! Obrigado!");
      setClaimingItem(null);
      setGuestName("");
    } else {
      error("Erro ao reservar o presente. Por favor tente novamente.");
    }
  };

  return (
    <section style={{ width: "100%", maxWidth: 800 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={c} fonts={fonts} />
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>
        
        {/* Accounts */}
        {inv.registryAccounts?.length > 0 && (
          <div style={{ textAlign: "center" }}>
            <p style={{ color: c.muted, marginBottom: "2rem", fontSize: "1.1rem" }}>Para quem deseja presentear com uma contribuição direta:</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
              {inv.registryAccounts.map(acc => (
                <div key={acc.id} style={{ background: c.card, padding: "2rem", borderRadius: "2rem", border: `1px solid ${c.primary}15`, position: "relative" }}>
                  <div style={{ color: c.primary, fontWeight: 800, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>{acc.type}</div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem" }}>{acc.accountNumber}</div>
                  <div style={{ color: c.muted, fontSize: "0.9rem" }}>{acc.accountHolder}</div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(acc.accountNumber);
                      success("Copiado!");
                    }}
                    style={{ position: "absolute", top: "1rem", right: "1rem", background: "none", border: "none", color: c.primary, cursor: "pointer", opacity: 0.5 }}
                  >
                    <Copy size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Items */}
        {localItems.length > 0 && (
          <div>
            <p style={{ color: c.muted, marginBottom: "2rem", fontSize: "1.1rem", textAlign: "center" }}>Alguns itens que gostaríamos para o nosso novo lar:</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
              {localItems.map(item => (
                <div key={item.id} style={{ background: c.card, padding: "1.5rem", borderRadius: "1.5rem", border: `1px solid ${c.primary}10`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", justifyContent: "space-between", minHeight: "170px" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
                    <div style={{ width: 60, height: 60, borderRadius: "50%", background: item.claimed ? "hsl(145 60% 50% / 0.1)" : `${c.primary}10`, color: item.claimed ? "hsl(145 60% 45%)" : c.primary, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem", transition: "all 0.3s ease" }}>
                      <Gift size={24} />
                    </div>
                    <div style={{ fontWeight: 700, marginBottom: "1rem", color: item.claimed ? c.muted : c.text, textDecoration: item.claimed ? "line-through" : "none" }}>{item.name}</div>
                  </div>
                  
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center", width: "100%" }}>
                    {item.link && (
                      <a href={item.link} target="_blank" rel="noopener noreferrer" style={{ padding: "0.5rem 1.25rem", borderRadius: "999px", background: "transparent", color: c.primary, border: `1px solid ${c.primary}40`, textDecoration: "none", fontSize: "0.82rem", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                        Ver Loja
                      </a>
                    )}
                    {item.claimed ? (
                      <span style={{ padding: "0.5rem 1.25rem", borderRadius: "999px", background: "hsl(145 60% 50% / 0.1)", color: "hsl(145 60% 45%)", border: "1px solid hsl(145 60% 50% / 0.2)", fontSize: "0.82rem", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                        ✓ Reservado
                      </span>
                    ) : (
                      <button 
                        onClick={() => setClaimingItem(item)}
                        style={{ padding: "0.5rem 1.25rem", borderRadius: "999px", background: c.primary, color: "#ffffff", border: "none", fontSize: "0.82rem", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: `0 4px 10px ${c.primary}20` }}
                      >
                        Oferecer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Claim Modal */}
      {claimingItem && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: "1.5rem"
        }}>
          <div style={{
            background: c.card,
            color: c.text,
            fontFamily: fonts.body ? `'${fonts.body}', sans-serif` : "inherit",
            border: `1.5px solid ${c.primary}30`,
            borderRadius: "2rem",
            padding: "2.5rem 2rem",
            maxWidth: "420px",
            width: "100%",
            boxShadow: "0 25px 50px rgba(0,0,0,0.25)",
            position: "relative"
          }}>
            <button 
              onClick={() => { setClaimingItem(null); setGuestName(""); }}
              style={{
                position: "absolute",
                top: "1.25rem",
                right: "1.25rem",
                background: "none",
                border: "none",
                color: c.muted,
                cursor: "pointer",
                padding: "0.25rem"
              }}
            >
              <X size={20} />
            </button>

            <h3 style={{ margin: "0 0 1rem", fontSize: "1.25rem", fontWeight: 700, fontFamily: fonts.heading ? `'${fonts.heading}', serif` : "inherit", color: c.primary }}>
              Reservar Presente
            </h3>
            
            <p style={{ margin: "0 0 1.5rem", fontSize: "0.9rem", color: c.muted, lineHeight: 1.5 }}>
              Para reservar o item <strong>{claimingItem.name}</strong>, por favor introduza o seu nome abaixo. Assim, os noivos saberão quem o ofereceu:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <input 
                type="text" 
                placeholder="O seu nome completo"
                value={guestName}
                onChange={e => setGuestName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.85rem 1.25rem",
                  border: `1.5px solid ${c.primary}30`,
                  borderRadius: "1rem",
                  background: "transparent",
                  color: c.text,
                  fontSize: "0.9rem",
                  outline: "none",
                  boxSizing: "border-box"
                }}
                autoFocus
              />

              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  onClick={() => { setClaimingItem(null); setGuestName(""); }}
                  style={{
                    flex: 1,
                    padding: "0.85rem",
                    borderRadius: "999px",
                    background: "none",
                    border: `1.5px solid ${c.primary}30`,
                    color: c.text,
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                  disabled={isSubmitting}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmClaim}
                  style={{
                    flex: 1,
                    padding: "0.85rem",
                    borderRadius: "999px",
                    background: c.primary,
                    border: "none",
                    color: "#ffffff",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: `0 8px 20px ${c.primary}30`
                  }}
                  disabled={isSubmitting || !guestName.trim()}
                >
                  {isSubmitting ? "A guardar..." : "Confirmar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
