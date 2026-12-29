"use client";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { invitePreviewPath } from "@/lib/preview-link";
import Link from "next/link";
import { Calendar, MapPin, ExternalLink, Share2, Palette, ImagePlus, Loader2 } from "lucide-react";
import type { Invitation } from "@/lib/invitations";
import type { Template } from "@/lib/templates";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitationNames } from "@/lib/couple-names";
import type { HeadcountStat } from "@/lib/guests/headcount";
import { isBirthday } from "@/lib/invitation-types";
import { useInstance } from "@/lib/InstanceContext";
import { hasPaidTools } from "@/lib/plans";
import { useCoverPhoto } from "@/hooks/useCoverPhoto";
import PhotoFailed from "./PhotoFailed";
import KeepsakeDownloadButton from "./KeepsakeDownloadButton";

interface DashboardHeroProps {
  inv: Invitation;
  tmpl: Template;
  id: string;
  stats: HeadcountStat[];
  onShare: () => void;
  copiedLink: boolean;
  /** Offers to add a cover photo; not while the essentials, above, already do. */
  askCover?: boolean;
  onSaved: (inv: Invitation) => void;
}

/**
 * The dashboard's identity card: the couple's own photo as a backdrop,
 * key facts overlaid, and the guest-count stats + quick actions living in
 * one glass footer instead of a separate grid of cards above it.
 */
export default function DashboardHero({ inv, tmpl, id, stats, onShare, copiedLink, askCover = true, onSaved }: DashboardHeroProps) {
  const { mode } = useInstance();
  const cover = useCoverPhoto(inv, onSaved);
  const primary = inv.customColors?.primary || tmpl.colors.primary;
  const secondary = inv.customColors?.secondary || tmpl.colors.secondary;

  return (
    <div id="convite" className="dash-hero">
      <div className="dash-hero-image">
        {inv.splashImage ? (
          <img src={inv.splashImage} alt="" style={{ objectPosition: coverPhotoPosition(inv) }} />
        ) : (
          // No cover yet: the invitation's own colours, not a stranger's
          // wedding photo, plus a way to add one.
          <>
            <div className="dash-hero-placeholder" style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }} />
            {askCover && <button type="button" className="btn btn-ghost btn-sm dash-hero-add-cover" disabled={cover.busy} onClick={cover.choose}>
              {cover.busy ? <><Loader2 className="spin" size={14} /> A enviar{cover.progress ? ` ${cover.progress}%` : "…"}</> : <><ImagePlus size={14} /> {cover.failed ? "Tentar de novo" : "Adicionar foto de capa"}</>}
            </button>}
            <input {...cover.input} />
          </>
        )}
        <div className="dash-hero-scrim" />

        <div className="dash-hero-title">
          <div className="dash-hero-status">
            <span className={`dash-hero-status-dot ${inv.status === "PUBLISHED" ? "live" : ""}`} />
            {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho, por publicar"}
          </div>
          <h2>{invitationNames(inv, "bride-first")}</h2>
          <div className="dash-hero-meta">
            <span><Calendar size={14} /> {formatDateBeautifully(inv.eventDate)}</span>
            {inv.location && <span><MapPin size={14} /> {inv.location}</span>}
          </div>
        </div>
      </div>

      <div className="dash-hero-footer">
        <PhotoFailed reason={cover.failed} />
        {stats.length > 0 && <div className="dash-hero-stats">
          {stats.map((s) => (
            <Link key={s.label} href={`/dashboard/${id}/guests?filter=${s.filter}`} className="dash-hero-stat hover-scale">
              <span className="dash-hero-stat-value" style={{ color: s.color }}>{s.value}</span>
              <span className="dash-hero-stat-label">{s.label}</span>
            </Link>
          ))}
        </div>}

        <div className="dash-hero-actions">
          {/* The template gallery is wedding templates; a birthday has one template so far. */}
          {!isBirthday(inv) && (
            <Link href={`/templates?invId=${inv.id}`} className="btn btn-ghost dash-hero-template" title={`Modelo: ${tmpl.name}`}>
              <span className="dash-hero-template-dot" style={{ background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})` }} />
              <Palette size={13} />
              Mudar modelo
            </Link>
          )}
          {/* A keepsake of a draft is nobody's: it comes with publishing. */}
          {inv.status === "PUBLISHED" && <KeepsakeDownloadButton invitationId={inv.id} locked={!hasPaidTools(mode, inv)} />}
          <button type="button" className="btn btn-ghost" onClick={onShare} title="Partilhar convite">
            <Share2 size={15} /> {copiedLink ? "Copiado!" : "Partilhar"}
          </button>
          {/* Quiet: the next step, above, is the page's one filled button. */}
          <Link href={invitePreviewPath(inv)} target="_blank" className="btn btn-ghost">
            <ExternalLink size={15} /> Ver Convite
          </Link>
        </div>
      </div>
    </div>
  );
}
