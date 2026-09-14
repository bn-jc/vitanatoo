"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { Gift, Copy, X, Check as CheckIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SectionTitle from "./SectionTitle";
import { type Invitation, type RegistryItem, claimRegistryItem, isDemoInvitationId, getDemoRegistryClaims, type InviteColors, type InviteFonts } from "@/lib/invitations";
import { useToast } from "../ui/Toast";

interface RegistryProps {
  inv: Invitation;
  colors: InviteColors;
  fonts: InviteFonts;
  title?: string;
  predefinedGuestName?: string;
  isOwner?: boolean;
  guestId?: string;
}

/** Small helper that calls onEscape when user presses Escape */
function EscapeHandler({ onEscape }: { onEscape: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onEscape(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onEscape]);
  return null;
}

const typeLabels: Record<string, string> = {
  MPESA: 'M-Pesa',
  EMOLA: 'e-Mola',
  MKESH: 'M-Kesh'
};

export default function Registry({ inv, colors, fonts, title = "Lista de Presentes", predefinedGuestName, isOwner = false, guestId }: RegistryProps) {

  const c = colors;
  const { success, error } = useToast();

  // Demo invitations aren't real rows, so a claim there is only ever kept
  // in this browser's sessionStorage (see claimRegistryItem) — merge it
  // back in so a returning-within-the-session visitor sees it stayed claimed.
  const withDemoClaims = useCallback((items: RegistryItem[]): RegistryItem[] => {
    if (!isDemoInvitationId(inv.id)) return items;
    const claims = getDemoRegistryClaims(inv.id);
    return items.map(item => claims[item.id] ? { ...item, claimed: true, claimedBy: claims[item.id] } : item);
  }, [inv.id]);

  const [localItems, setLocalItems] = useState<RegistryItem[]>(() => withDemoClaims(inv.registryItems || []));
  const [claimingItem, setClaimingItem] = useState<RegistryItem | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestNameError, setGuestNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showClaimCelebration, setShowClaimCelebration] = useState(false);

  useEffect(() => {
    setLocalItems(withDemoClaims(inv.registryItems || []));
  }, [inv.registryItems, withDemoClaims]);

  const handleConfirmClaim = async () => {
    if (!claimingItem) return;

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setGuestNameError("Por favor, introduza o seu nome.");
      return;
    }
    if (trimmedName.length > 100) {
      setGuestNameError("O nome não pode ter mais de 100 caracteres.");
      return;
    }
    setGuestNameError(null);
    setIsSubmitting(true);
    const ok = await claimRegistryItem(inv.id, claimingItem.id, trimmedName, guestId);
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
      setGuestNameError(null);
      setShowClaimCelebration(true);
      setTimeout(() => setShowClaimCelebration(false), 5000);
    } else {
      error("Erro ao reservar o presente. Por favor tente novamente.");
    }
  };

  const handleClaimClick = async (item: RegistryItem) => {
    if (predefinedGuestName && predefinedGuestName.trim() !== "") {
      setIsSubmitting(true);
      const ok = await claimRegistryItem(inv.id, item.id, predefinedGuestName, guestId);
      setIsSubmitting(false);

      if (ok) {
        setLocalItems(prev => prev.map(i => {
          if (i.id === item.id) {
            return { ...i, claimed: true };
          }
          return i;
        }));
        success("Presente reservado com sucesso! Obrigado!");
        setShowClaimCelebration(true);
        setTimeout(() => setShowClaimCelebration(false), 5000);
      } else {
        error("Erro ao reservar o presente. Por favor tente novamente.");
      }
    } else {
      setClaimingItem(item);
    }
  };

  return (
    <section style={{ width: "100%", maxWidth: 800 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={c} fonts={fonts} />
      )}

      {/* Progress Tracker (Gamification) */}
      {localItems.length > 0 && (
        <div style={{
          background: `linear-gradient(135deg, color-mix(in srgb, ${c.card} 85%, transparent), color-mix(in srgb, ${c.bg} 85%, transparent))`,
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: `1.5px solid ${c.primary}15`,
          borderRadius: "2rem",
          padding: "2rem",
          textAlign: "center",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
          maxWidth: "500px",
          margin: "0 auto 3rem"
        }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: c.primary, letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
            Construindo o Nosso Lar 🏡
          </span>
          <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", fontWeight: 700, margin: "0 0 1rem", color: c.text }}>
            {localItems.filter(item => item.claimed).length} de {localItems.length} Presentes Oferecidos
          </h4>
          
          {/* Progress Bar */}
          {(() => {
            const claimedCount = localItems.filter(item => item.claimed).length;
            const rate = localItems.length > 0 ? Math.round((claimedCount / localItems.length) * 100) : 0;
            
            const getCelebrationMessage = (rate: number) => {
              if (rate === 0) return "Ajude-nos a equipar o nosso novo ninho! Escolha um item abaixo. 🏠";
              if (rate < 30) return "Os primeiros presentes estão reservados! A nossa casinha agradece. 🍳";
              if (rate < 50) return "Quase metade dos itens reservados! Que generosidade maravilhosa! 🛋️";
              if (rate < 70) return "Mais de metade dos itens reservados! Que generosidade maravilhosa! 🛋️";
              if (rate < 90) return "Mais de 70% dos presentes garantidos! O nosso novo lar está a ganhar vida! 📺";
              return "Tudo pronto para o nosso novo começo! Muito obrigado pelo vosso amor e carinho! 🏡✨";
            };

            return (
              <>
                <div style={{ width: "100%", height: "10px", background: `${c.primary}15`, borderRadius: "999px", overflow: "hidden", position: "relative", marginBottom: "0.75rem" }}>
                  <div style={{ width: `${rate}%`, height: "100%", background: c.primary, borderRadius: "999px", transition: "width 1s cubic-bezier(0.4, 0, 0.2, 1)" }} />
                </div>
                <p style={{ color: c.muted, fontSize: "0.85rem", margin: 0, lineHeight: 1.4 }}>
                  {getCelebrationMessage(rate)}
                </p>
              </>
            );
          })()}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>
        
        {/* Accounts */}
        {inv.registryAccounts?.length > 0 && (
          <div style={{ textAlign: "center" }}>
            <p style={{ color: c.muted, marginBottom: "2rem", fontSize: "1.1rem" }}>Para quem deseja presentear com uma contribuição direta:</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
              {inv.registryAccounts.map(acc => (
                <div key={acc.id} style={{ background: c.card, padding: "2rem", borderRadius: "2rem", border: `1px solid ${c.primary}15`, position: "relative" }}>
                  <div style={{ color: c.primary, fontWeight: 800, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>
                    {acc.type === 'IBAN' ? (acc.bankName || "Transferência Bancária") : (typeLabels[acc.type] || acc.type)}
                  </div>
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
                    <div style={{ position: "relative", width: 60, height: 60, marginBottom: "1rem" }}>
                      <div style={{ width: 60, height: 60, borderRadius: "50%", background: item.claimed ? "hsl(145 60% 50% / 0.1)" : `${c.primary}10`, color: item.claimed ? "hsl(145 60% 45%)" : c.primary, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.3s ease" }}>
                        <Gift size={24} />
                      </div>
                      {item.claimed && (
                        <div style={{ position: "absolute", bottom: -4, right: -4, width: 22, height: 22, borderRadius: "50%", background: "hsl(145 60% 45%)", display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${c.card}` }}>
                          <CheckIcon size={12} color="white" strokeWidth={3} />
                        </div>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, marginBottom: "1rem", color: item.claimed ? c.muted : c.text, opacity: item.claimed ? 0.7 : 1 }}>{item.name}</div>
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
                        onClick={() => handleClaimClick(item)}
                        style={{
                          padding: "0.5rem 1.25rem",
                          borderRadius: "999px",
                          background: c.primary,
                          color: "#ffffff",
                          border: "none",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: `0 4px 10px ${c.primary}20`,
                        }}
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

      {/* Escape key handler */}
      {claimingItem && (
        <EscapeHandler onEscape={() => { setClaimingItem(null); setGuestName(""); }} />
      )}

      {/* Claim Modal */}
      <AnimatePresence>
      {claimingItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-modal-title"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1.5rem"
          }}>
          <motion.div
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            style={{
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

            <h3 id="claim-modal-title" style={{ margin: "0 0 1rem", fontSize: "1.25rem", fontWeight: 700, fontFamily: fonts.heading ? `'${fonts.heading}', serif` : "inherit", color: c.primary }}>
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
                maxLength={100}
                onChange={e => {
                  setGuestName(e.target.value);
                  if (guestNameError) setGuestNameError(null);
                }}
                style={{
                  width: "100%",
                  padding: "0.85rem 1.25rem",
                  border: `1.5px solid ${guestNameError ? 'rgba(239,68,68,0.6)' : c.primary + '30'}`,
                  borderRadius: "1rem",
                  background: "transparent",
                  color: c.text,
                  fontSize: "0.9rem",
                  outline: "none",
                  boxSizing: "border-box"
                }}
                autoFocus
              />
              {/* Character counter */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.35rem" }}>
                {guestNameError ? (
                  <span style={{ fontSize: "0.78rem", color: "rgba(239,68,68,0.9)", fontWeight: 500 }}>⚠️ {guestNameError}</span>
                ) : <span />}
                <span style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: guestName.length >= 90 ? "rgba(239,68,68,0.8)" : c.muted
                }}>
                  {guestName.length}/100
                </span>
              </div>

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
                    boxShadow: `0 8px 20px ${c.primary}30`,
                  }}
                  disabled={isSubmitting || !guestName.trim() || guestName.trim().length > 100}
                >
                  {isSubmitting ? "A guardar..." : "Confirmar"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Claim Celebration Effect (Confetti) */}
      {showClaimCelebration && (
        <div style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 99999,
          overflow: "hidden"
        }}>
          {Array.from({ length: 30 }).map((_, i) => {
            const size = Math.random() * 20 + 15;
            const left = Math.random() * 100;
            const delay = Math.random() * 1.5;
            const duration = Math.random() * 2.5 + 2;
            const colorsList = ["#fbbf24", "#f43f5e", "#ec4899", "#3b82f6", "#10b981", "#8b5cf6"];
            const color = colorsList[Math.floor(Math.random() * colorsList.length)];
            const type = Math.random() > 0.5 ? "❤" : "🎉";
            
            return (
              <div 
                key={i} 
                style={{
                  position: "absolute",
                  left: `${left}%`,
                  top: "-50px",
                  fontSize: `${size}px`,
                  color: color,
                  opacity: 0.8,
                  animationDelay: `${delay}s`,
                  animation: `registry-confetti-fall ${duration}s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards`
                }}
              >
                {type}
              </div>
            );
          })}
          <style>{`
            @keyframes registry-confetti-fall {
              0% { transform: translateY(-50px) rotate(0deg) scale(0.5); opacity: 0; }
              10% { opacity: 1; }
              90% { opacity: 1; }
              100% { transform: translateY(110vh) rotate(360deg) scale(1.2); opacity: 0; }
            }
          `}</style>
        </div>
      )}
    </section>
  );
}
