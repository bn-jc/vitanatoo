"use client";
import React, { useRef, useState } from "react";
import { X, Copy, Users } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface CloneInvitationModalProps {
  show: boolean;
  defaultTitle: string;
  /** Another day of the same event, not a copy: asks for its date too. */
  day?: boolean;
  /** Off where there are no tables to copy: the free plan (src/lib/plans.ts). */
  withTables?: boolean;
  onClose: () => void;
  onConfirm: (options: { title: string; includeGuests: boolean; includeTables: boolean; eventDate?: string }) => void | Promise<void>;
}

export default function CloneInvitationModal({ show, defaultTitle, day = false, withTables = true, onClose, onConfirm }: CloneInvitationModalProps) {
  const [title, setTitle] = useState(defaultTitle);
  const [eventDate, setEventDate] = useState("");
  const [includeGuests, setIncludeGuests] = useState(false);
  const [includeTables, setIncludeTables] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, show, submitting ? undefined : onClose);

  if (!show) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirm({ title: title.trim(), includeGuests, includeTables, ...(day ? { eventDate } : {}) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <div
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(12px)",
          zIndex: 300, padding: "2rem 1rem", overflowY: "auto",
          display: "flex", alignItems: "flex-start", justifyContent: "center",
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="clone-invitation-title"
          tabIndex={-1}
          className="auth-card modal-container anim-up"
          style={{
            outline: "none",
            width: "100%", maxWidth: 460, boxSizing: "border-box",
            background: "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
            border: "1px solid hsl(var(--border))",
            boxShadow: "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
            padding: "2rem", margin: "2rem auto",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h2 id="clone-invitation-title" style={{ fontSize: "1.4rem", fontWeight: 700, fontFamily: "var(--serif)", display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Copy size={20} className="grad" aria-hidden="true" /> {day ? "Adicionar outro dia" : "Duplicar Convite"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="btn btn-ghost"
              style={{ padding: "0.4rem", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", width: "2.25rem", height: "2.25rem" }}
            >
              <X size={18} />
            </button>
          </div>

          <p style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem", lineHeight: 1.5 }}>
            {day
              ? "Começa com o mesmo aspeto e os mesmos textos, como rascunho. Os nomes são os mesmos e não se podem mudar; o resto pode."
              : <>Cria um novo convite com o mesmo design, textos e configurações — útil para um casamento em dois dias (ex: &quot;Sábado&quot; e &quot;Domingo&quot;). O novo convite começa como rascunho, com o seu próprio URL.</>}
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div className="field">
              <label htmlFor="clone-invitation-modal-titulo-do-novo-convite" className="label">{day ? "Nome deste dia" : "Título do Novo Convite"}</label>
              <input id="clone-invitation-modal-titulo-do-novo-convite"
                type="text"
                required
                className="input"
                placeholder={day ? "Ex: Domingo" : undefined}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {day && (
              <div className="field">
                <label htmlFor="clone-invitation-modal-data" className="label">Data</label>
                <input id="clone-invitation-modal-data" type="date" required className="input" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
              </div>
            )}

            <div className="field" style={{ margin: 0 }}>
              <label className="label" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <Users size={14} aria-hidden /> {day ? "Copiar também" : "O que mais quer duplicar?"}
              </label>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "0.4rem" }}>
                <label style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", padding: "0.85rem 1rem", borderRadius: "0.85rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={includeGuests}
                    onChange={(e) => {
                      setIncludeGuests(e.target.checked);
                      if (!e.target.checked) setIncludeTables(false);
                    }}
                    style={{ marginTop: "0.2rem" }}
                  />
                  <span>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>Lista de convidados</span>
                    <br />
                    <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>
                      Copia os convidados (nome, telemóvel, nº de pessoas) com o estado de RSVP reiniciado para pendente.
                    </span>
                  </span>
                </label>
                {withTables && <label style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", padding: "0.85rem 1rem", borderRadius: "0.85rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={includeTables}
                    onChange={(e) => setIncludeTables(e.target.checked)}
                    style={{ marginTop: "0.2rem" }}
                  />
                  <span>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>Mapa de mesas</span>
                    <br />
                    <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>
                      Copia as mesas. {includeGuests ? "Os convidados copiados mantêm a mesa atribuída." : "Sem a lista de convidados, as mesas ficam vazias."}
                    </span>
                  </span>
                </label>}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !title.trim() || (day && !eventDate)}
              style={{ color: "white", marginTop: "0.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", width: "100%" }}
            >
              <Copy size={16} />
              <span>{day ? (submitting ? "A adicionar…" : "Adicionar dia") : submitting ? "A duplicar..." : "Duplicar Convite"}</span>
            </button>
          </form>
        </div>
      </div>
    </Portal>
  );
}
