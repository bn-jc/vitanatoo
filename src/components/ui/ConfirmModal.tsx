"use client";
import { Trash2, type LucideIcon } from "lucide-react";

export interface ConfirmModalState {
  show: boolean;
  title: string;
  description: string;
  confirmText?: string;
  icon?: LucideIcon;
  onConfirm: () => void;
}

interface ConfirmModalProps {
  confirmModal: ConfirmModalState | null;
  onCancel: () => void;
}

export default function ConfirmModal({ confirmModal, onCancel }: ConfirmModalProps) {
  if (!confirmModal || !confirmModal.show) return null;

  const Icon = confirmModal.icon || Trash2;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
      <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
        <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
          <Icon size={24} color="hsl(0 80% 60%)" />
        </div>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          {confirmModal.title}
        </h3>
        <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
          {confirmModal.description}
        </p>
        <div style={{ display: "flex", gap: "1rem" }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onCancel}>
            Cancelar
          </button>
          <button
            style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white", transition: "opacity 0.2s" }}
            onClick={() => {
              confirmModal.onConfirm();
              onCancel();
            }}>
            {confirmModal.confirmText || "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  );
}
