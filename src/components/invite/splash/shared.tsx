import type React from "react";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

/**
 * Where the cover photo sits when the screen trims it. A tall photo on a wide
 * screen loses its top and bottom, and faces are usually in the upper part,
 * so keep more of the top. Covers saved as wide strips (before photos kept
 * their own shape) are never trimmed top/bottom, so they look the same.
 */
export const COVER_PHOTO_POSITION = "center 35%";

/** Where the envelope cover is in its opening animation. */
export type EnvelopeState = "closed" | "opening" | "open" | "slid-out";

/** What every cover style gets from `Splash`. */
export interface CoverProps {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  theme: "light" | "dark";
  /** The guest's name, trimmed; "" on the preview and the demos. */
  addressee: string;
  /** "Válido para 3 pessoas", or null when there's no guest or it's just them. */
  partySize: string | null;
  /** The couple's names in the order they chose. */
  firstName: string;
  secondName: string;
  handleOpenInvite: () => void;
  sanitizeText: (text: string | null | undefined, fallback?: string) => string;
  formatDate: (dateStr: string) => string;
}

/** "Para {name}": who this invite was sent to, on every splash style. The
 * size and position come from `style`; the colours from the splash it sits on. */
export function SplashAddressee({
  name,
  f,
  labelColor,
  nameColor,
  singleLine = false,
  style
}: {
  name: string;
  f: InviteFonts;
  labelColor: string;
  nameColor: string;
  /** One line with an ellipsis, instead of wrapping onto a second line. */
  singleLine?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-testid="splash-addressee"
      style={{
        maxWidth: "100%",
        textAlign: "center",
        fontFamily: `'${f.heading}', serif`,
        fontWeight: 600,
        lineHeight: 1.25,
        color: nameColor,
        ...(singleLine
          ? { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }
          : // At most two lines: the splash can't scroll, so a very long
            // name mustn't push the open button off a short phone screen.
            {
              overflowWrap: "anywhere",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden"
            }),
        ...style
      }}
    >
      <span
        style={{
          fontFamily: `'${f.body}', sans-serif`,
          fontSize: "0.6rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.25em",
          color: labelColor
        }}
      >
        Para
      </span>{" "}
      {name}
    </div>
  );
}

/** "Válido para 3 pessoas": a small pill under the addressee, in a tint of
 * the invitation's main colour so it reads apart from the name above it
 * (translucent white instead on a photo or a dark card). */
export function SplashPartySize({
  text,
  f,
  c,
  onDark = false,
  style
}: {
  text: string;
  f: InviteFonts;
  c: InviteColors;
  onDark?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-testid="splash-party-size"
      style={{
        width: "fit-content",
        maxWidth: "100%",
        marginLeft: "auto",
        marginRight: "auto",
        padding: "0.3rem 0.85rem",
        borderRadius: "999px",
        boxSizing: "border-box",
        background: onDark ? "rgba(255,255,255,0.14)" : `${c.primary}14`,
        border: `1px solid ${onDark ? "rgba(255,255,255,0.4)" : `${c.primary}45`}`,
        backdropFilter: onDark ? "blur(6px)" : undefined,
        color: onDark ? "#ffffff" : c.primary,
        fontFamily: `'${f.body}', sans-serif`,
        fontSize: "0.66rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.16em",
        lineHeight: 1.4,
        textAlign: "center",
        ...style
      }}
    >
      {text}
    </div>
  );
}
