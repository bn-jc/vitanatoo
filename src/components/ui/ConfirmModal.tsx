"use client";
import { useLayoutEffect, useRef } from "react";
import { Trash2, type LucideIcon } from "lucide-react";
import { useDialogA11y } from "@/hooks/useDialogA11y";

/** One thing a confirmation is about to change: what it is now and what it will be. */
export interface ConfirmChange {
  label: string;
  from: string;
  to: string;
}

export interface ConfirmModalState {
  show: boolean;
  title: string;
  description: string;
  /** The exact text that will go out (e.g. a WhatsApp message), shown under the description as the guest will read it. */
  preview?: string;
  /** What will change, each as it is now and as it will be. */
  changes?: ConfirmChange[];
  /** When and where guests will come, to check before they can see it: a question and a line per moment. */
  schedule?: { question: string; rows: { time: string; title: string; place: string }[] };
  /** Something worth doing first, though nothing stops them (publishing without photos). */
  reminder?: string;
  /** A line under the preview (e.g. who's left out). */
  note?: string;
  /** What this fixes for good, large, with what that means under it (the names, on publishing). */
  lasting?: { value: string; text: string };
  confirmText?: string;
  cancelText?: string;
  icon?: LucideIcon;
  /**
   * "danger" (the default) is for removing or losing something: red, with a
   * bin icon and "Remover" on the button. "primary" is for everything else
   * (e.g. publishing), in the invitation's own colour.
   */
  tone?: "danger" | "primary";
  /**
   * For /admin, where it's someone else's account: starts on Cancelar whatever
   * the tone, so a stray Enter changes nothing, and a "primary" one is dark,
   * since the brand's crimson is too close to the red of removing something.
   */
  careful?: boolean;
  onConfirm: () => void;
  /** Closed without confirming, whichever way. */
  onCancel?: () => void;
}

interface ConfirmModalProps {
  confirmModal: ConfirmModalState | null;
  onCancel: () => void;
}

export default function ConfirmModal({ confirmModal, onCancel: onClose }: ConfirmModalProps) {
  const open = !!confirmModal?.show;
  const onCancel = () => {
    confirmModal?.onCancel?.();
    onClose();
  };

  // Escape closes it, like every other dialog; focus stays inside and goes
  // back to what opened it.
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, open, onCancel);

  // On a short phone, focusing its button scrolls it down past what there is to read first.
  useLayoutEffect(() => {
    if (open && dialogRef.current) dialogRef.current.scrollTop = 0;
  }, [open]);

  if (!confirmModal || !open) return null;

  const danger = (confirmModal.tone ?? "danger") === "danger";
  const startOnCancel = danger || !!confirmModal.careful;
  const Icon = confirmModal.icon || Trash2;
  const dark = !danger && !!confirmModal.careful;
  const accent = danger ? "hsl(0 80% 55%)" : dark ? "hsl(var(--fg))" : "hsl(var(--p))";

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
    >
      <div ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby="confirm-modal-title" aria-describedby="confirm-modal-description" tabIndex={-1} className="modal-container anim-up" style={{ outline: "none", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "clamp(1.4rem, 7vw, 2.5rem)", maxWidth: 420, width: "100%", maxHeight: "calc(100dvh - 2rem)", overflowY: "auto", overscrollBehavior: "contain", textAlign: "center" }}>
        {/* With what it fixes shown large, the icon only pushes the buttons off a phone. */}
        {!confirmModal.lasting && <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: danger ? "hsl(0 80% 60%/0.15)" : dark ? "hsl(var(--fg) / 0.08)" : "hsl(var(--p) / 0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
          <Icon size={24} color={danger ? "hsl(0 80% 60%)" : accent} />
        </div>}
        <h3 id="confirm-modal-title" style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          {confirmModal.title}
        </h3>
        <div id="confirm-modal-description" style={{ marginBottom: "2rem" }}>
          <p style={{ color: "hsl(var(--fg2))", lineHeight: 1.6 }}>
            {confirmModal.description}
          </p>
          {confirmModal.preview && (
            <blockquote style={{ margin: "1rem 0 0", padding: "0.9rem 1rem", maxHeight: "min(16rem, 38vh)", overflowY: "auto", textAlign: "left", whiteSpace: "pre-wrap", fontSize: "0.86rem", lineHeight: 1.5, color: "hsl(var(--fg))", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", borderRadius: "1rem" }}>
              {confirmModal.preview}
            </blockquote>
          )}
          {confirmModal.changes && confirmModal.changes.length > 0 && (
            <dl style={{ margin: "1rem 0 0", padding: "0.9rem 1rem", display: "grid", gap: "0.7rem", maxHeight: "min(18rem, 40vh)", overflowY: "auto", textAlign: "left", fontSize: "0.9rem", lineHeight: 1.45, background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", borderRadius: "1rem" }}>
              {confirmModal.changes.map((c) => (
                <div key={c.label}>
                  <dt style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>{c.label}</dt>
                  <dd style={{ margin: 0, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
                    <span style={{ color: "hsl(var(--fg2))" }}>{c.from}</span> <span aria-hidden>→</span><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}> passa a </span> <strong>{c.to}</strong>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {confirmModal.lasting && (
            <div style={{ marginTop: "1rem", padding: "0.85rem 1rem", borderRadius: "1rem", background: "hsl(var(--p) / 0.07)", border: "1px solid hsl(var(--p) / 0.3)" }}>
              <strong style={{ display: "block", fontFamily: "var(--serif)", fontSize: "1.25rem", lineHeight: 1.3, overflowWrap: "anywhere" }}>{confirmModal.lasting.value}</strong>
              <span style={{ display: "block", marginTop: "0.25rem", fontSize: "0.9rem", lineHeight: 1.45 }}>{confirmModal.lasting.text}</span>
            </div>
          )}
          {confirmModal.schedule && (
            <div style={{ marginTop: "0.75rem", padding: "0.85rem 1rem", borderRadius: "1rem", textAlign: "left", fontSize: "0.9rem", lineHeight: 1.45, background: "hsl(var(--p) / 0.07)", border: "1px solid hsl(var(--p) / 0.3)" }}>
              <strong>{confirmModal.schedule.question}</strong>
              {confirmModal.schedule.rows.length > 0 && (
                <ul style={{ listStyle: "none", margin: "0.5rem 0 0", padding: 0, display: "grid", gap: "0.4rem" }}>
                  {confirmModal.schedule.rows.map((row, i) => (
                    <li key={i} style={{ display: "flex", gap: "0.75rem" }}>
                      {row.time && <span style={{ flex: "none", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{row.time}</span>}
                      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                        {row.title}
                        {row.place && <span style={{ display: "block", fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>{row.place}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {confirmModal.reminder && (
            <p style={{ marginTop: "1rem", padding: "0.75rem 1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", fontSize: "0.9rem", lineHeight: 1.5 }}>
              {confirmModal.reminder}
            </p>
          )}
          {confirmModal.note && (
            <p style={{ marginTop: "0.75rem", color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5 }}>
              {confirmModal.note}
            </p>
          )}
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          {/* Focus starts on the safe choice: Cancelar when something would be
              lost (or it was asked for), so a stray Enter doesn't delete anything. */}
          <button type="button" autoFocus={startOnCancel} className="btn btn-ghost" style={{ flex: 1 }} onClick={onCancel}>
            {confirmModal.cancelText || "Cancelar"}
          </button>
          <button
            type="button"
            autoFocus={!startOnCancel}
            style={{ flex: 1, padding: "0.9rem 0.6rem", whiteSpace: "nowrap", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: accent, color: dark ? "hsl(var(--bg))" : "white", transition: "opacity 0.2s" }}
            onClick={() => {
              confirmModal.onConfirm();
              onClose();
            }}>
            {confirmModal.confirmText || (danger ? "Remover" : "Confirmar")}
          </button>
        </div>
      </div>
    </div>
  );
}
