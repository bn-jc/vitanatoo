"use client";
import { useRef, type ReactNode } from "react";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import type { BulkSendStatus } from "@/hooks/guests/useSendMessage";
import Portal from "@/components/ui/Portal";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface BulkSendProgressModalProps {
  guests: Guest[];
  statuses: Record<string, BulkSendStatus>;
  running: boolean;
  done: boolean;
  cancelled: boolean;
  sentCount: number;
  failedCount: number;
  onCancel: () => void;
  onClose: () => void;
  onRetryFailed: () => void;
}

const STATUS_ICON: Record<BulkSendStatus, ReactNode> = {
  queued: <span style={{ width: 14, height: 14, borderRadius: "50%", border: "1.5px solid hsl(var(--border))", display: "inline-block" }} />,
  sending: <Loader2 className="spin" size={14} style={{ color: "hsl(var(--p))" }} />,
  sent: <Check size={14} style={{ color: "hsl(var(--ok))" }} />,
  failed: <X size={14} style={{ color: "hsl(var(--error))" }} />,
};

const STATUS_LABEL: Record<BulkSendStatus, string> = {
  queued: "Na fila",
  sending: "A enviar",
  sent: "Enviada",
  failed: "Falhou",
};

export default function BulkSendProgressModal({
  guests,
  statuses,
  running,
  done,
  cancelled,
  sentCount,
  failedCount,
  onCancel,
  onClose,
  onRetryFailed,
}: BulkSendProgressModalProps) {
  const total = guests.length;
  const processed = sentCount + failedCount;
  const pct = total > 0 ? Math.round((processed / total) * 100) : 0;
  const notSent = Object.values(statuses).filter((s) => s === "queued").length;
  const title = done
    ? "Envio concluído"
    : !cancelled
      ? "A enviar mensagens..."
      : running
        ? "A cancelar..."
        : "Envio cancelado";
  const dialogRef = useRef<HTMLDivElement>(null);
  // Escape closes it only once nothing is sending (Cancelar stops a send).
  useDialogA11y(dialogRef, true, running ? undefined : onClose);

  return (
    <Portal>
      <div style={{ position: "fixed", inset: 0, zIndex: 360, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-send-title"
          tabIndex={-1}
          className="modal-container anim-up"
          style={{ outline: "none", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.75rem", padding: "1.75rem", maxWidth: 480, width: "100%", maxHeight: "85vh", display: "flex", flexDirection: "column", gap: "1.25rem" }}
        >
          <div>
            <h2 id="bulk-send-title" style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>
              {title}
            </h2>
            <p aria-live="polite" style={{ margin: "0.35rem 0 0", fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>
              {processed}/{total} processados · {sentCount} enviados{failedCount > 0 ? ` · ${failedCount} falharam` : ""}{cancelled && !running && notSent > 0 ? ` · ${notSent} por enviar` : ""}
            </p>
            {running && (
              <p style={{ margin: "0.5rem 0 0", fontSize: "0.78rem", color: "hsl(var(--fg2))", lineHeight: 1.45 }}>
                Mantenha esta página aberta até terminar.
              </p>
            )}
          </div>

          <div role="progressbar" aria-label="Progresso do envio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ width: "100%", height: 6, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: failedCount > 0 ? "hsl(45 90% 50%)" : "#25D366", borderRadius: 999, transition: "width 0.3s ease" }} />
          </div>

          <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
            {guests.map((g) => (
              <div key={g.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.5rem 0.75rem", borderRadius: "0.75rem", background: "hsl(var(--bg2))" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{g.name}</span>
                <span role="img" aria-label={STATUS_LABEL[statuses[g.id] ?? "queued"]} style={{ display: "inline-flex" }}>{STATUS_ICON[statuses[g.id] ?? "queued"]}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.75rem" }}>
            {running ? (
              <button type="button" onClick={onCancel} disabled={cancelled} className="btn btn-ghost" style={{ flex: 1 }}>
                Cancelar
              </button>
            ) : (
              <>
                {failedCount > 0 && (
                  <button type="button" onClick={onRetryFailed} className="btn btn-ghost" style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                    <RotateCcw size={14} /> Tentar Novamente ({failedCount})
                  </button>
                )}
                <button type="button" onClick={onClose} data-autofocus className="btn btn-primary" style={{ flex: 1, color: "white" }}>
                  Fechar
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
