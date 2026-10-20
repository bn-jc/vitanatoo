"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import type { BulkSendStatus } from "@/hooks/guests/useSendMessage";
import Portal from "@/components/ui/Portal";

interface BulkSendProgressModalProps {
  guests: Guest[];
  statuses: Record<string, BulkSendStatus>;
  running: boolean;
  done: boolean;
  sentCount: number;
  failedCount: number;
  /** When the next message goes out, while the send waits between guests. */
  nextSendAt?: number | null;
  onCancel: () => void;
  onClose: () => void;
  onRetryFailed: () => void;
}

const STATUS_ICON: Record<BulkSendStatus, ReactNode> = {
  queued: <span style={{ width: 14, height: 14, borderRadius: "50%", border: "1.5px solid hsl(var(--border))", display: "inline-block" }} />,
  sending: <Loader2 className="spin" size={14} style={{ color: "hsl(var(--p))" }} />,
  sent: <Check size={14} style={{ color: "hsl(145 60% 45%)" }} />,
  failed: <X size={14} style={{ color: "hsl(350 75% 55%)" }} />,
};

/** Seconds until `at`, re-rendered every second. */
function useSecondsUntil(at: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return at === null ? null : Math.max(0, Math.ceil((at - now) / 1000));
}

const formatWait = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function BulkSendProgressModal({
  guests,
  statuses,
  running,
  done,
  sentCount,
  failedCount,
  nextSendAt = null,
  onCancel,
  onClose,
  onRetryFailed,
}: BulkSendProgressModalProps) {
  const total = guests.length;
  const processed = sentCount + failedCount;
  const pct = total > 0 ? Math.round((processed / total) * 100) : 0;
  const secondsToNext = useSecondsUntil(running ? nextSendAt : null);

  return (
    <Portal>
      <div style={{ position: "fixed", inset: 0, zIndex: 360, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
        <div
          className="modal-container anim-up"
          style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.75rem", padding: "1.75rem", maxWidth: 480, width: "100%", maxHeight: "85vh", display: "flex", flexDirection: "column", gap: "1.25rem" }}
        >
          <div>
            <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>
              {done ? "Envio concluído" : "A enviar mensagens..."}
            </h4>
            <p style={{ margin: "0.35rem 0 0", fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>
              {processed}/{total} processados · {sentCount} enviados{failedCount > 0 ? ` · ${failedCount} falharam` : ""}
            </p>
            {running && (
              <p style={{ margin: "0.5rem 0 0", fontSize: "0.78rem", color: "hsl(var(--fg2))", lineHeight: 1.45 }}>
                {secondsToNext !== null && <><strong>Próxima mensagem em {formatWait(secondsToNext)}.</strong>{" "}</>}
                Enviamos com pausas, como uma pessoa, para o WhatsApp não bloquear o número. Mantenha esta página aberta até terminar.
              </p>
            )}
          </div>

          <div style={{ width: "100%", height: 6, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: failedCount > 0 ? "hsl(45 90% 50%)" : "#25D366", borderRadius: 999, transition: "width 0.3s ease" }} />
          </div>

          <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
            {guests.map((g) => (
              <div key={g.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.5rem 0.75rem", borderRadius: "0.75rem", background: "hsl(var(--bg2))" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{g.name}</span>
                {STATUS_ICON[statuses[g.id] ?? "queued"]}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.75rem" }}>
            {running ? (
              <button type="button" onClick={onCancel} className="btn btn-ghost" style={{ flex: 1 }}>
                Cancelar
              </button>
            ) : (
              <>
                {failedCount > 0 && (
                  <button type="button" onClick={onRetryFailed} className="btn btn-ghost" style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                    <RotateCcw size={14} /> Tentar Novamente ({failedCount})
                  </button>
                )}
                <button type="button" onClick={onClose} className="btn btn-primary" style={{ flex: 1, color: "white" }}>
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
