"use client";
import { Check, Copy, ExternalLink } from "lucide-react";
import { WhatsAppIcon } from "./GuestTableRow";

interface GuestActionButtonsProps {
  eventSlug: string;
  guestSlug: string;
  isCopied: boolean;
  onCopyLink: () => void;
  onWhatsAppShare: () => void;
  /** compact=true renders the smaller mobile-card sizing */
  compact?: boolean;
}

export default function GuestActionButtons({
  eventSlug,
  guestSlug,
  isCopied,
  onCopyLink,
  onWhatsAppShare,
  compact = false,
}: GuestActionButtonsProps) {
  const iconSize = compact ? 13 : 14;
  // Compact (phone) buttons still give a ~36px tap target.
  const padding = compact ? "0.6rem" : "0.5rem";
  const borderRadius = compact ? "0.5rem" : "0.75rem";
  const baseButtonStyle = {
    padding,
    borderRadius,
    border: "1px solid hsl(var(--border))",
    transition: "all 0.2s ease",
    ...(compact ? { display: "flex" as const, alignItems: "center" as const } : {}),
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost"
        style={{
          ...baseButtonStyle,
          fontSize: compact ? undefined : "0.75rem",
          background: isCopied ? "hsl(145 60% 50% / 0.1)" : "hsl(var(--bg2))",
          color: isCopied ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
        }}
        onClick={onCopyLink}
        title="Copiar Link"
        aria-label={isCopied ? "Link copiado" : "Copiar link"}
      >
        {isCopied ? <Check size={iconSize} /> : <Copy size={iconSize} />}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        style={{
          padding,
          fontSize: compact ? undefined : "0.75rem",
          background: "hsl(145 60% 50% / 0.08)",
          color: "hsl(145 60% 45%)",
          border: "1px solid hsl(145 60% 50% / 0.2)",
          borderRadius,
          transition: "all 0.2s ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        onClick={onWhatsAppShare}
        title={compact ? "WhatsApp" : "Enviar por WhatsApp"}
        aria-label="Enviar por WhatsApp"
      >
        <WhatsAppIcon size={iconSize} />
      </button>

      <a
        href={`/${eventSlug}/${guestSlug}`}
        target="_blank"
        rel="noreferrer"
        className="btn btn-ghost"
        style={{
          padding,
          fontSize: compact ? undefined : "0.75rem",
          textDecoration: "none",
          background: "hsl(var(--bg2))",
          color: "hsl(var(--fg2))",
          border: "1px solid hsl(var(--border))",
          borderRadius,
          transition: "all 0.2s ease",
          display: "flex",
          alignItems: "center",
        }}
        title="Ver Convite"
        aria-label="Ver convite deste convidado"
      >
        <ExternalLink size={iconSize} />
      </a>
    </>
  );
}
