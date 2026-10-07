"use client";
import React, { useState } from "react";
import { Loader2 } from "lucide-react";

interface RsvpCardPreviewProps {
  /** The card endpoint, without a query (`/api/guests/[id]/rsvp-card`). */
  src: string;
  colors: { primary: string; muted: string; border?: string };
  /** For reusing this preview for another image (the image invite); the
   * defaults are the confirmation card's own. */
  alt?: string;
  linkLabel?: string;
  testId?: string;
}

/**
 * A thumbnail of a guest's confirmation card, shown above its Foto/PDF
 * download buttons in the dashboard's guest drawer. Tapping it opens the full-size image. Drawing
 * the card takes a moment, so a spinner holds its place; if it can't be
 * drawn the preview disappears and the buttons stay.
 */
export default function RsvpCardPreview({ src, colors, alt = "Pré-visualização do cartão de confirmação", linkLabel = "Ver o cartão em tamanho real", testId = "rsvp-card-preview" }: RsvpCardPreviewProps) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  if (state === "error") return null;

  const imageUrl = `${src}?format=png&inline=1`;
  return (
    <a
      href={imageUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={linkLabel}
      data-testid={testId}
      style={{
        position: "relative",
        display: "block",
        width: "100%",
        maxWidth: 240,
        aspectRatio: "4 / 5",
        margin: "0 auto 1.2rem",
        borderRadius: "0.75rem",
        overflow: "hidden",
        border: `1px solid ${colors.border ?? `${colors.primary}25`}`,
        boxShadow: "0 12px 30px rgba(0,0,0,0.08)",
      }}
    >
      {state === "loading" && (
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: colors.muted }}>
          <Loader2 size={22} className="spin" />
        </span>
      )}
      <img
        src={imageUrl}
        alt={alt}
        onLoad={() => setState("loaded")}
        onError={() => setState("error")}
        style={{ width: "100%", height: "100%", objectFit: "cover", opacity: state === "loaded" ? 1 : 0, transition: "opacity 0.3s" }}
      />
    </a>
  );
}
