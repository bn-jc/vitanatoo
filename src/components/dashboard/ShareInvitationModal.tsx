"use client";
import React, { useState } from "react";
import { Heart, X, Copy, ExternalLink } from "lucide-react";

interface ShareInvitationModalProps {
  showShareModal: boolean;
  setShowShareModal: (show: boolean) => void;
  id: string;
  brideName: string;
  groomName: string;
  levelTitle: string;
}

export default function ShareInvitationModal({
  showShareModal,
  setShowShareModal,
  id,
  brideName,
  groomName,
  levelTitle
}: ShareInvitationModalProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!showShareModal) return null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
      <div className="glass modal-container anim-scale" style={{ maxWidth: 500, width: "100%", padding: "2rem", border: "1px solid hsl(var(--p)/0.2)", position: "relative", borderRadius: "1.5rem" }}>
        <button 
          onClick={() => {
            setShowShareModal(false);
            setCopiedText(false);
            setCopiedLink(false);
          }} 
          style={{ position: "absolute", top: "1.25rem", right: "1.25rem", background: "none", border: "none", color: "hsl(var(--fg2))", cursor: "pointer", padding: "0.25rem" }}
        >
          <X size={20} />
        </button>
        
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "hsl(var(--p))", letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
            Partilhar Conquista 🌟
          </span>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
            O vosso convite brilha!
          </h3>
        </div>

        {/* Elegant E-Card Mockup Preview */}
        <div style={{
          background: "linear-gradient(135deg, hsl(340 70% 60%), hsl(280 80% 50%))",
          padding: "2px",
          borderRadius: "1.25rem",
          boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
          marginBottom: "1.5rem"
        }}>
          <div style={{
            background: "hsl(var(--card))",
            borderRadius: "1.2rem",
            padding: "1.5rem 1rem",
            textAlign: "center",
            backgroundImage: `radial-gradient(hsl(var(--p)/0.03) 1px, transparent 1px)`,
            backgroundSize: "16px 16px",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{ position: "absolute", inset: 0, border: "1px solid hsl(var(--p)/0.1)", margin: "0.5rem", borderRadius: "0.85rem", pointerEvents: "none" }} />
            
            <Heart fill="hsl(340 80% 55%)" color="hsl(340 80% 55%)" size={24} style={{ margin: "0 auto 0.75rem", animation: "pulse 2s infinite" }} />
            
            <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", fontWeight: 700, margin: "0 0 0.5rem", color: "hsl(var(--fg))" }}>
              {brideName} & {groomName}
            </h4>
            
            <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "hsl(var(--fg2))", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>
              Convite Oficial do Casamento
            </div>
            
            <div style={{ 
              display: "inline-flex", 
              alignItems: "center", 
              gap: "0.3rem", 
              fontSize: "0.8rem", 
              fontWeight: 700, 
              color: "white", 
              background: "linear-gradient(135deg, hsl(340 80% 50%), hsl(280 80% 50%))",
              padding: "0.3rem 0.85rem", 
              borderRadius: "999px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)"
            }}>
              {levelTitle}
            </div>
            
            <div style={{ fontSize: "0.7rem", color: "hsl(var(--fg2))", marginTop: "0.75rem" }}>
              Criado com amor na <strong>Vitana</strong>
            </div>
          </div>
        </div>

        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", textAlign: "center", lineHeight: 1.5, marginBottom: "1.5rem" }}>
          Partilhe esta conquista com a família, padrinhos ou nas suas redes sociais para celebrar cada passo da organização do vosso grande dia!
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {/* Copy Text Button */}
          <button
            type="button"
            onClick={() => {
              const shareText = `*O nosso convite de casamento digital oficial está a ficar incrível!* 💍✨\nAtingimos o nível *${levelTitle.split(' ')[0]} ${levelTitle.split(' ').slice(1).join(' ')}* no Centro de Excelência da Vitana! \n\nVenham ver como está a ficar maravilhoso e confirmem a vossa presença aqui: ${window.location.origin}/invite/${id}`;
              navigator.clipboard.writeText(shareText);
              setCopiedText(true);
              setCopiedLink(false);
              setTimeout(() => setCopiedText(false), 2500);
            }}
            className="btn btn-primary"
            style={{ color: "white", padding: "0.8rem", fontSize: "0.9rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
          >
            <Copy size={16} /> {copiedText ? "Mensagem Copiada! ✓" : "Copiar Mensagem Festiva"}
          </button>

          {/* Copy Invite Link */}
          <button
            type="button"
            onClick={() => {
              const inviteUrl = `${window.location.origin}/invite/${id}`;
              navigator.clipboard.writeText(inviteUrl);
              setCopiedLink(true);
              setCopiedText(false);
              setTimeout(() => setCopiedLink(false), 2500);
            }}
            className="btn btn-ghost"
            style={{ padding: "0.8rem", fontSize: "0.9rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", border: "1px solid hsl(var(--border))" }}
          >
            <ExternalLink size={16} /> {copiedLink ? "Link Copiado! ✓" : "Copiar Link do Convite"}
          </button>
        </div>
      </div>
    </div>
  );
}
