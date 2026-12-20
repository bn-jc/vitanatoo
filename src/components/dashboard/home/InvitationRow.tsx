import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { InvitationListItem } from "@/lib/invitations";
import { formatDate } from "@/lib/date-utils";
import { countdownLabel, daysUntil } from "@/lib/dashboard-home";
import SmallPhoto from "@/components/invite/SmallPhoto";
import { invitationLook } from "./invitationLook";

/** One invitation as a compact row (the dashboard home's "Lista" layout). */
export default function InvitationRow({ inv, now }: { inv: InvitationListItem; now: Date }) {
  const { heading, colors, photo } = invitationLook(inv);
  const published = inv.status === "PUBLISHED";
  const days = daysUntil(inv.eventDate, now);
  const countdown = countdownLabel(days);
  const stats = inv.guestStats;

  return (
    <li>
      <Link href={`/dashboard/${inv.id}`} className="dh-row" aria-label={`${heading}, abrir o painel`}>
        <span className="dh-thumb" style={{ background: colors.bg, color: colors.primary }} aria-hidden>
          {photo ? <SmallPhoto src={photo} alt="" className="dh-thumb-img" /> : <span style={{ fontFamily: "var(--serif)", fontWeight: 700, fontSize: "1.25rem" }}>{heading.trim().charAt(0).toUpperCase()}</span>}
        </span>
        <span className="dh-row-main">
          <span className="dh-row-title">
            <span className="dh-row-heading">{heading}</span>
            <span className="dh-row-status" data-published={published || undefined}>{published ? "Publicado" : "Rascunho"}</span>
          </span>
          <span className="dh-row-meta">
            {formatDate(inv.eventDate)}
            {countdown && <span className="dh-row-count" data-past={days !== null && days < 0 ? true : undefined}>{countdown}</span>}
            {stats && (
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {stats.total === 0 ? "Ainda sem convidados" : (
                  <>
                    <strong style={{ color: "hsl(var(--fg))", fontWeight: 600 }}>{stats.confirmed}/{stats.total} confirmados</strong>
                    {stats.pending > 0 && ` · ${stats.pending} ${stats.pending === 1 ? "pendente" : "pendentes"}`}
                  </>
                )}
              </span>
            )}
          </span>
        </span>
        <ChevronRight size={18} aria-hidden className="dh-row-chev" />
      </Link>
    </li>
  );
}
