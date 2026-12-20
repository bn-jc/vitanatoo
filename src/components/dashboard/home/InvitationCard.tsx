import Link from "next/link";
import { ArrowUpRight, Cake, Calendar, Heart } from "lucide-react";
import type { InvitationListItem } from "@/lib/invitations";
import { invitationNames } from "@/lib/couple-names";
import { formatDateBeautifully } from "@/lib/date-utils";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "@/lib/invite-colors";
import { countdownLabel, daysUntil } from "@/lib/dashboard-home";
import SmallPhoto from "@/components/invite/SmallPhoto";

/**
 * One invitation on the dashboard home: drawn in its own template's colours
 * and cover photo, so each reads as the invitation it is, with the date,
 * how long until it, and the guests' answers at a glance.
 */
export default function InvitationCard({ inv, index, now }: { inv: InvitationListItem; index: number; now: Date }) {
  const tmpl = getTemplate(inv.templateId || "vitana");
  const theme = tmpl.defaultTheme ?? (tmpl.category === "Dark" ? "dark" : "light");
  const colors = resolveInviteColors(inv, tmpl, theme);
  const heading = inv.title?.trim() || invitationNames(inv, "bride-first");
  const isBirthday = inv.type === "birthday";
  const published = inv.status === "PUBLISHED";
  const days = daysUntil(inv.eventDate, now);
  const countdown = countdownLabel(days);
  const photo = inv.splashImage || null;
  const stats = inv.guestStats;
  const declined = stats ? Math.max(0, stats.total - stats.confirmed - stats.pending) : 0;

  return (
    <Link href={`/dashboard/${inv.id}`} className="dh-card" style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }} aria-label={`${heading}, abrir o painel`}>
      <div className="dh-cover" style={{ background: colors.bg }}>
        {photo ? (
          <>
            <SmallPhoto src={photo} alt="" className="dh-cover-img" sizes="(max-width: 700px) 100vw, 460px" />
            <div className="dh-scrim" />
          </>
        ) : (
          <div aria-hidden style={{ position: "absolute", inset: 0, background: `radial-gradient(120% 90% at 85% 0%, ${colors.primary}33, transparent 60%), radial-gradient(90% 80% at 0% 100%, ${colors.secondary}26, transparent 55%)` }} />
        )}
        <span className="dh-status" data-published={published || undefined}>
          <span aria-hidden className="dh-status-dot" />
          {published ? "Publicado" : "Rascunho"}
        </span>
        <div className="dh-cover-text" style={{ color: photo ? "#fff" : colors.text }}>
          <h2 className="dh-heading" style={{ color: photo ? "#fff" : colors.primary }}>{heading}</h2>
        </div>
      </div>

      <div className="dh-body">
        <div className="dh-when">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", minWidth: 0 }}>
            <Calendar size={15} aria-hidden style={{ flexShrink: 0, color: "hsl(var(--fg2))" }} />
            <span>{formatDateBeautifully(inv.eventDate)}</span>
          </span>
          {countdown && <span className="dh-countdown" data-past={days !== null && days < 0 ? true : undefined}>{countdown}</span>}
        </div>

        {stats && (
          <div className="dh-guests">
            <p style={{ margin: 0, fontSize: "0.86rem", color: "hsl(var(--fg2))" }}>
              {stats.total === 0 ? "Ainda sem convidados" : (
                <>
                  <strong style={{ color: "hsl(var(--fg))", fontVariantNumeric: "tabular-nums" }}>{stats.confirmed}/{stats.total} confirmados</strong>
                  {stats.pending > 0 && ` · ${stats.pending} ${stats.pending === 1 ? "pendente" : "pendentes"}`}
                </>
              )}
            </p>
            {stats.total > 0 && (
              <div className="dh-bar" role="img" aria-label={`${stats.confirmed} confirmados, ${stats.pending} por responder, ${declined} não vêm`}>
                {stats.confirmed > 0 && <span style={{ flexGrow: stats.confirmed, background: "hsl(var(--ok))" }} />}
                {stats.pending > 0 && <span style={{ flexGrow: stats.pending, background: "hsl(var(--fg2) / 0.28)" }} />}
                {declined > 0 && <span style={{ flexGrow: declined, background: "hsl(var(--error) / 0.55)" }} />}
              </div>
            )}
          </div>
        )}

        <div className="dh-foot">
          <span className="dh-open">
            Abrir painel <ArrowUpRight size={16} aria-hidden />
          </span>
          <span className="dh-kind">
            {isBirthday ? <Cake size={14} aria-hidden /> : <Heart size={14} aria-hidden />}
            {isBirthday ? "Aniversário" : "Casamento"}
          </span>
        </div>
      </div>
    </Link>
  );
}
