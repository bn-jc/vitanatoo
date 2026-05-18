"use client";
import React from 'react';
import { Gift, Copy } from "lucide-react";
import SectionTitle from "./SectionTitle";
import { type Invitation } from "@/lib/invitations";
import { useToast } from "../ui/Toast";

interface RegistryProps {
  inv: Invitation;
  colors: any;
  fonts: any;
  title?: string;
}

export default function Registry({ inv, colors, fonts, title = "Lista de Presentes" }: RegistryProps) {
  const c = colors;
  const { success } = useToast();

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
        {inv.registryItems?.length > 0 && (
          <div>
            <p style={{ color: c.muted, marginBottom: "2rem", fontSize: "1.1rem", textAlign: "center" }}>Alguns itens que gostaríamos para o nosso novo lar:</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
              {inv.registryItems.map(item => (
                <div key={item.id} style={{ background: c.card, padding: "1.5rem", borderRadius: "1.5rem", border: `1px solid ${c.primary}10`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                  <div style={{ width: 60, height: 60, borderRadius: "50%", background: `${c.primary}10`, color: c.primary, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
                    <Gift size={24} />
                  </div>
                  <div style={{ fontWeight: 700, marginBottom: "1rem" }}>{item.name}</div>
                  {item.link && (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" style={{ padding: "0.5rem 1.25rem", borderRadius: "999px", background: "transparent", color: c.primary, border: `1px solid ${c.primary}40`, textDecoration: "none", fontSize: "0.85rem", fontWeight: 700 }}>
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
