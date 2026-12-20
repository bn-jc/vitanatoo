"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { getRetentionDate } from "@/lib/invitations";
import { formatDate } from "@/lib/date-utils";
import { RETENTION_MONTHS, daysUntil, isRetentionWarningDue } from "@/lib/retention";

/**
 * Shown at the top of an invitation's dashboard during its last
 * RETENTION_WARNING_DAYS before it's deleted (src/lib/retention.ts, the
 * terms' section 7): the date, what goes with it, and where to export the
 * guest list first. Nothing otherwise, or off the shared app.
 */
export default function RetentionNotice({ invitationId, now }: { invitationId: string; now?: Date }) {
  const [deletesOn, setDeletesOn] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRetentionDate(invitationId).then((iso) => {
      if (!cancelled) setDeletesOn(iso ? new Date(iso) : null);
    });
    return () => { cancelled = true; };
  }, [invitationId]);

  const today = now ?? new Date();
  if (!deletesOn || !isRetentionWarningDue(deletesOn, today)) return null;

  const days = daysUntil(deletesOn, today);
  const when = days === 0 ? "hoje" : days === 1 ? "amanhã" : `daqui a ${days} dias`;

  return (
    <div
      role="note"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "0.75rem",
        padding: "0.95rem 1.1rem",
        marginBottom: "1.25rem",
        borderRadius: "1rem",
        border: "1px solid hsl(var(--warn) / 0.35)",
        background: "hsl(var(--warn) / 0.08)",
        fontSize: "0.88rem",
        lineHeight: 1.5,
      }}
    >
      <Clock size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: "0.1rem", color: "hsl(var(--warn))" }} />
      <p style={{ margin: 0, minWidth: 0, textWrap: "pretty" }}>
        <strong>Este convite vai ser apagado a {formatDate(deletesOn.toISOString())}</strong> ({when}), {RETENTION_MONTHS} meses depois do evento, com os convidados, as respostas, as mensagens e as fotografias.{" "}
        Se quiser guardar a lista de convidados,{" "}
        <Link href={`/dashboard/${invitationId}/guests`} style={{ color: "hsl(var(--p))", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "3px" }}>
          exporte-a para Excel
        </Link>{" "}
        antes dessa data.
      </p>
    </div>
  );
}
