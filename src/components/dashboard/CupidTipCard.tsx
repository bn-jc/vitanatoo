"use client";
import React from "react";
import Link from "next/link";

interface CupidTipCardProps {
  cupidTip: {
    title: string;
    text: string;
    actionText: string;
    actionUrl: string | null;
  };
  setShowShareModal: (show: boolean) => void;
}

export default function CupidTipCard({ cupidTip, setShowShareModal }: CupidTipCardProps) {
  return (
    <div style={{
      background: "linear-gradient(135deg, hsl(340 85% 60%/0.07), hsl(350 90% 65%/0.03))",
      border: "1px solid hsl(340 85% 60%/0.12)",
      borderRadius: "1.25rem",
      padding: "1.25rem 1.5rem",
      marginBottom: "2rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1.5rem",
      flexWrap: "wrap",
      position: "relative",
      overflow: "hidden",
      boxShadow: "0 4px 15px rgba(219, 39, 119, 0.02)"
    }}>
      <div style={{ position: "absolute", width: 80, height: 80, borderRadius: "50%", background: "hsl(340 85% 60%/0.02)", top: -30, left: -30 }} />
      
      <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start", flex: 1, minWidth: 260 }}>
        <div style={{ 
          fontSize: "2rem", 
          lineHeight: 1, 
          transform: "rotate(-10deg)", 
          filter: "drop-shadow(0 2px 5px rgba(219,39,119,0.15))"
        }}>
          💘
        </div>
        <div>
          <h4 style={{ 
            fontFamily: "var(--serif)", 
            fontSize: "1.05rem", 
            fontWeight: 700, 
            color: "hsl(340 85% 55%)", 
            marginBottom: "0.25rem",
            display: "flex",
            alignItems: "center",
            gap: "0.35rem" 
          }}>
            Dicas do Cupido: {cupidTip.title}
          </h4>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5 }}>
            {cupidTip.text}
          </p>
        </div>
      </div>

      {cupidTip.actionUrl ? (
        <Link 
          href={cupidTip.actionUrl}
          className="btn hover-scale"
          style={{ 
            padding: "0.5rem 1.25rem", 
            fontSize: "0.8rem", 
            fontWeight: 700, 
            color: "white", 
            background: "linear-gradient(135deg, hsl(340 80% 55%), hsl(350 85% 50%))",
            border: "none",
            borderRadius: "999px",
            boxShadow: "0 4px 12px rgba(219, 39, 119, 0.15)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
            textDecoration: "none"
          }}
        >
          {cupidTip.actionText} →
        </Link>
      ) : (
        <button 
          type="button"
          onClick={() => setShowShareModal(true)}
          className="btn hover-scale"
          style={{ 
            padding: "0.5rem 1.25rem", 
            fontSize: "0.8rem", 
            fontWeight: 700, 
            color: "white", 
            background: "linear-gradient(135deg, hsl(340 80% 55%), hsl(350 85% 50%))",
            border: "none",
            borderRadius: "999px",
            boxShadow: "0 4px 12px rgba(219, 39, 119, 0.15)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem"
          }}
        >
          {cupidTip.actionText} 🌟
        </button>
      )}
    </div>
  );
}
