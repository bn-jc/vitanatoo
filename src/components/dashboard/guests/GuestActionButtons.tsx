"use client";
import { Check, Copy, ExternalLink } from "lucide-react";
import { generateSlugPath } from "@/lib/slug";
import { WhatsAppIcon } from "./GuestTableRow";

interface GuestActionButtonsProps {
  invitationId: string;
  guestId: string;
  isAllowedToAccess: boolean;
  isCopied: boolean;
  onCopyLink: () => void;
  onWhatsAppShare: () => void;
  /** compact=true renders the smaller mobile-card sizing */
  compact?: boolean;
}

export default function GuestActionButtons({
  invitationId,
  guestId,
  isAllowedToAccess,
  isCopied,
  onCopyLink,
  onWhatsAppShare,
  compact = false,
}: GuestActionButtonsProps) {
  const iconSize = compact ? 13 : 14;
  const padding = compact ? "0.4rem" : "0.5rem";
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
        disabled={!isAllowedToAccess}
        style={{
          ...baseButtonStyle,
          fontSize: compact ? undefined : "0.75rem",
          background: isCopied ? "hsl(145 60% 50% / 0.1)" : "hsl(var(--bg2))",
          color: isCopied ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
          opacity: !isAllowedToAccess ? 0.5 : 1,
          cursor: !isAllowedToAccess ? "not-allowed" : "pointer",
        }}
        onClick={onCopyLink}
        title={!isAllowedToAccess ? "Ativação necessária" : "Copiar Link"}
      >
        {isCopied ? <Check size={iconSize} /> : <Copy size={iconSize} />}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        disabled={!isAllowedToAccess}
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
          opacity: !isAllowedToAccess ? 0.5 : 1,
          cursor: !isAllowedToAccess ? "not-allowed" : "pointer",
        }}
        onClick={onWhatsAppShare}
        title={!isAllowedToAccess ? "Ativação necessária" : compact ? "WhatsApp" : "Enviar por WhatsApp"}
      >
        <WhatsAppIcon size={iconSize} />
      </button>

      {!isAllowedToAccess ? (
        <button
          type="button"
          className="btn btn-ghost"
          disabled
          style={{
            padding,
            fontSize: compact ? undefined : "0.75rem",
            background: "hsl(var(--bg2))",
            color: "hsl(var(--fg2))",
            border: "1px solid hsl(var(--border))",
            borderRadius,
            transition: "all 0.2s ease",
            opacity: 0.5,
            cursor: "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          title="Ativação necessária"
        >
          <ExternalLink size={iconSize} />
        </button>
      ) : (
        <a
          href={`${generateSlugPath(invitationId, guestId)}`}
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
        >
          <ExternalLink size={iconSize} />
        </a>
      )}
    </>
  );
}
