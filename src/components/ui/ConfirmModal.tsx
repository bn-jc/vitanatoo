"use client";
import { useEffect } from "react";
import { Trash2, type LucideIcon } from "lucide-react";

export interface ConfirmModalState {
  show: boolean;
  title: string;
  description: string;
  confirmText?: string;
  icon?: LucideIcon;
  /**
   * "danger" (the default) is for removing or losing something: red, with a
   * bin icon and "Remover" on the button. "primary" is for everything else
   * (e.g. publishing), in the invitation's own colour.
   */
  tone?: "danger" | "primary";
  onConfirm: () => void;
}

interface ConfirmModalProps {
  confirmModal: ConfirmModalState | null;
  onCancel: () => void;
}

export default function ConfirmModal({ confirmModal, onCancel }: ConfirmModalProps) {
  const open = !!confirmModal?.show;

  // Escape closes it, like every other dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!confirmModal || !open) return null;

  const danger = (confirmModal.tone ?? "danger") === "danger";
  const Icon = confirmModal.icon || Trash2;
  const accent = danger ? "hsl(0 80% 55%)" : "hsl(var(--p))";

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
    >
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-modal-title" className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
        <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: danger ? "hsl(0 80% 60%/0.15)" : "hsl(var(--p) / 0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
          <Icon size={24} color={danger ? "hsl(0 80% 60%)" : "hsl(var(--p))"} />
        </div>
        <h3 id="confirm-modal-title" style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          {confirmModal.title}
        </h3>
        <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
          {confirmModal.description}
        </p>
        <div style={{ display: "flex", gap: "1rem" }}>
          {/* Focus starts on the safe choice: Cancelar when something would be
              lost, so a stray Enter doesn't delete anything. */}
          <button type="button" autoFocus={danger} className="btn btn-ghost" style={{ flex: 1 }} onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            autoFocus={!danger}
            style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: accent, color: "white", transition: "opacity 0.2s" }}
            onClick={() => {
              confirmModal.onConfirm();
              onCancel();
            }}>
            {confirmModal.confirmText || (danger ? "Remover" : "Confirmar")}
          </button>
        </div>
      </div>
    </div>
  );
}
