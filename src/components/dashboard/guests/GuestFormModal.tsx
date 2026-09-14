"use client";
import React from "react";
import { X, User, Phone, Users, UserPlus } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { type Table } from "@/lib/invitations";

export interface GuestFormValues {
  name: string;
  phone: string;
  count: number;
  childrenCount: number;
  tableId: string;
  message: string;
}

interface GuestFormModalProps {
  show: boolean;
  guestForm: GuestFormValues;
  setGuestForm: React.Dispatch<React.SetStateAction<GuestFormValues>>;
  tables: Table[];
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function GuestFormModal({
  show,
  guestForm,
  setGuestForm,
  tables,
  onSubmit,
  onClose,
}: GuestFormModalProps) {
  if (!show) return null;

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.75)",
          backdropFilter: "blur(12px)",
          zIndex: 300,
          padding: "2rem 1rem",
          overflowY: "auto",
        }}
      >
        <div
          className="auth-card modal-container anim-up"
          style={{
            width: "100%",
            maxWidth: 460,
            boxSizing: "border-box",
            background:
              "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
            border: "1px solid hsl(var(--border))",
            boxShadow:
              "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
            padding: "2rem",
            margin: "2rem auto",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1.5rem",
            }}
          >
            <h2
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                fontFamily: "var(--serif)",
              }}
            >
              {guestForm.count > 1 ? "Novo Grupo/Família 👥" : "Novo Convidado 👤"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost"
              style={{
                padding: "0.4rem",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "2.25rem",
                height: "2.25rem",
                transition: "all 0.2s",
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Form */}
          <form
            onSubmit={onSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}
          >
            <div className="field">
              <label className="label">Nome do Convidado / Família</label>
              <div className="input-wrap">
                <User className="input-icon" size={17} />
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="Ex: Família Silva"
                  value={guestForm.name}
                  onChange={(e) =>
                    setGuestForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="field">
              <label className="label">Telemóvel (Opcional)</label>
              <div className="input-wrap">
                <Phone className="input-icon" size={17} />
                <input
                  type="tel"
                  className="input"
                  placeholder="84 000 0000"
                  value={guestForm.phone}
                  onChange={(e) =>
                    setGuestForm((p) => ({ ...p, phone: e.target.value }))
                  }
                />
              </div>
            </div>

            <div
              style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}
            >
              <div className="field">
                <label className="label">Nº de Pessoas</label>
                <div className="input-wrap">
                  <Users className="input-icon" size={17} />
                  <input
                    type="number"
                    min="1"
                    className="input"
                    value={guestForm.count}
                    onChange={(e) => {
                      const count = parseInt(e.target.value) || 1;
                      setGuestForm((p) => ({
                        ...p,
                        count,
                        childrenCount: Math.min(p.childrenCount, count),
                      }));
                    }}
                  />
                </div>
              </div>
              <div className="field">
                <label className="label">Nº de Crianças</label>
                <div className="input-wrap">
                  <Users className="input-icon" size={17} />
                  <input
                    type="number"
                    min="0"
                    max={guestForm.count}
                    className="input"
                    value={guestForm.childrenCount}
                    onChange={(e) =>
                      setGuestForm((p) => ({
                        ...p,
                        childrenCount: Math.min(
                          Math.max(parseInt(e.target.value) || 0, 0),
                          p.count
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="field">
              <label className="label">Mesa (Opcional)</label>
              <div className="input-wrap">
                <svg
                  className="input-icon"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 12h16" />
                  <path d="M4 18h16" />
                  <path d="M4 6h16" />
                  <path d="M12 6v12" />
                </svg>
                <select
                  className="input"
                  value={guestForm.tableId}
                  onChange={(e) =>
                    setGuestForm((p) => ({ ...p, tableId: e.target.value }))
                  }
                >
                  <option value="">Sem Mesa</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label className="label">
                Mensagem Personalizada do Convite (Opcional)
              </label>
              <textarea
                className="input"
                rows={3}
                style={{
                  borderRadius: "1rem",
                  background: "hsl(var(--card2))",
                  border: "1px solid hsl(var(--border))",
                  color: "hsl(var(--fg))",
                  padding: "1rem 1.25rem",
                  fontSize: "0.95rem",
                  lineHeight: 1.45,
                  resize: "vertical",
                }}
                placeholder="Mensagem específica para este convidado. Deixe em branco para usar a mensagem padrão do convite."
                value={guestForm.message}
                onChange={(e) =>
                  setGuestForm((p) => ({ ...p, message: e.target.value }))
                }
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{
                color: "white",
                marginTop: "1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                width: "100%",
              }}
            >
              <UserPlus size={16} />
              <span>Adicionar Convidado</span>
            </button>
          </form>
        </div>
      </div>
    </Portal>
  );
}
