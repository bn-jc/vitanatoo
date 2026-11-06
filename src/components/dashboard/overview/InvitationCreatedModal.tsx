"use client";
import { useRef } from "react";
import Link from "next/link";
import { Heart, Settings, X } from "lucide-react";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface InvitationCreatedModalProps {
  id: string;
  onClose: () => void;
}

export default function InvitationCreatedModal({ id, onClose }: InvitationCreatedModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(ref, true, onClose);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="invitation-created-title" tabIndex={-1} className="glass modal-container anim-scale" style={{ outline: "none", maxWidth: 500, width: "100%", padding: "2.5rem", textAlign: "center", border: "1px solid hsl(var(--p)/0.2)", position: "relative" }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          style={{ position: "absolute", top: "1.25rem", right: "1.25rem", background: "none", border: "none", color: "hsl(var(--fg2))", cursor: "pointer", padding: "0.25rem" }}
        >
          <X size={20} />
        </button>
        <div style={{ width: 70, height: 70, borderRadius: "50%", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
          <Heart fill="hsl(var(--p))" color="hsl(var(--p))" size={32} className="beat-animation" aria-hidden="true" />
        </div>
        <h2 id="invitation-created-title" style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "1rem", color: "hsl(var(--fg))" }}>
          Convite Criado com Sucesso! 🎉
        </h2>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "2rem" }}>
          O vosso convite de casamento digital foi criado com as configurações padrão! Pode personalizar os textos, cores, imagens, músicas, história, mural e todas as outras opções agora mesmo nas configurações do convite.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <Link
            href={`/dashboard/${id}/settings`}
            onClick={onClose}
            className="btn btn-primary"
            style={{ color: "white", padding: "0.9rem", fontSize: "0.95rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
          >
            <Settings size={18} /> Personalizar Convite
          </Link>
          <button type="button" onClick={onClose} data-autofocus className="btn btn-ghost" style={{ padding: "0.9rem", fontSize: "0.95rem" }}>
            Ir para o Painel
          </button>
        </div>
      </div>
    </div>
  );
}
