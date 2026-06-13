"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";

export function GDPRNotice() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    // Check local storage for existing consent
    const consent = localStorage.getItem("vitana-gdpr-consent");
    if (!consent) {
      // Trigger slide-in animation shortly after mount
      const timer = setTimeout(() => {
        setVisible(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Do not show GDPR notice on guest invitation pages
  if (pathname?.startsWith("/invite") || pathname?.startsWith("/convite")) {
    return null;
  }

  const handleAccept = () => {
    localStorage.setItem("vitana-gdpr-consent", "accepted");
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem("vitana-gdpr-consent", "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.5rem",
        left: "1.5rem",
        right: "1.5rem",
        zIndex: 9999,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          pointerEvents: "auto",
          maxWidth: "520px",
          width: "100%",
          padding: "1.5rem",
          borderRadius: "1.25rem",
          background: "hsl(var(--card))",
          border: "1px solid hsl(var(--border))",
          boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          animation: "gdpr-slide-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        }}
      >
        {/* Style block for animation and keyframes */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes gdpr-slide-up {
            from {
              opacity: 0;
              transform: translateY(24px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}} />

        <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
          <div
            style={{
              background: "hsl(var(--p)/15)",
              color: "hsl(var(--p))",
              padding: "0.6rem",
              borderRadius: "0.75rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={22} />
          </div>

          <div style={{ flex: 1 }}>
            <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.25rem", color: "hsl(var(--fg))" }}>
              Valorizamos a sua privacidade
            </h4>
            <p style={{ fontSize: "0.825rem", color: "hsl(var(--fg2))", lineHeight: 1.45 }}>
              Utilizamos cookies e tecnologias semelhantes para melhorar a sua experiência, analisar o tráfego do site e garantir o funcionamento seguro da plataforma de RSVP de casamentos de acordo com o RGPD (GDPR). Ao clicar em "Aceitar Todos", concorda com o uso de cookies.
            </p>
          </div>

          <button
            onClick={() => setVisible(false)}
            style={{
              background: "none",
              border: "none",
              color: "hsl(var(--fg2))",
              cursor: "pointer",
              padding: "0.25rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: 0.7,
              transition: "opacity 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.7")}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            onClick={handleDecline}
            className="btn btn-ghost"
            style={{
              padding: "0.5rem 1rem",
              fontSize: "0.8rem",
              border: "1px solid hsl(var(--border))",
              color: "hsl(var(--fg2))",
              borderRadius: "0.75rem",
            }}
          >
            Recusar
          </button>
          <button
            onClick={handleAccept}
            className="btn btn-primary"
            style={{
              padding: "0.5rem 1.25rem",
              fontSize: "0.8rem",
              color: "white",
              borderRadius: "0.75rem",
              fontWeight: 600,
            }}
          >
            Aceitar Todos
          </button>
        </div>
      </div>
    </div>
  );
}
