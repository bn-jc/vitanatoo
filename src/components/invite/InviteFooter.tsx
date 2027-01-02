"use client";
import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { type InviteColors } from "@/lib/invitations";
import { buildVitanaReferralUrl, type VitanaReferralSource } from "@/lib/site-url";
import { trackInviteFeature, type InviteTrackingContext } from "@/lib/posthog-client";

interface InviteFooterProps {
  colors: InviteColors;
  /** "demo" on the public sample invitations, so their clicks don't count as
   * referrals from a real couple. */
  source: VitanaReferralSource;
  /** Without links: the invitation being made, seen by its own maker, who is already here. */
  plain?: boolean;
  tracking?: InviteTrackingContext;
}

const subscribeNever = () => () => {};

/**
 * The invitation's closing footer, with a "made with Vitana" credit linking
 * to the brand site. Every guest who opens an invitation sees it, so it's
 * our main referral path; the link carries UTM params naming the referring
 * couple's instance (see buildVitanaReferralUrl).
 */
export default function InviteFooter({ colors: c, source, plain = false, tracking }: InviteFooterProps) {
  // The couple's hostname only exists in the browser (one image serves every
  // host): null during SSR and hydration, then the real hostname.
  const host = useSyncExternalStore(subscribeNever, () => window.location.hostname, () => null);
  const href = buildVitanaReferralUrl(source, source === "invite" ? host : null);

  const onClick = () => trackInviteFeature("vitana_credit", "click", tracking, { source });

  const credit = <>Convite criado com <span style={{ color: c.primary, fontWeight: 800 }}>Vitana.rsvp</span></>;

  return (
    <footer style={{
      marginTop: "3rem",
      // Bottom padding clears the fixed floating nav (.invite-nav: ~1.5rem
      // offset + ~4.5rem tall) so the last lines aren't hidden behind it.
      padding: "3rem 1.5rem calc(8.5rem + env(safe-area-inset-bottom, 0px))",
      borderTop: `1px solid ${c.primary}15`,
      textAlign: "center",
      color: c.muted,
      fontSize: "0.8rem",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "1.25rem"
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "2.5rem",
        height: "2.5rem",
        borderRadius: "50%",
        background: `${c.primary}08`,
        border: `1px solid ${c.primary}15`
      }}>
        <Heart size={14} color={c.primary} fill={c.primary} style={{ animation: "pulse 2s infinite" }} />
      </div>
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.5rem",
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        fontSize: "0.72rem",
        fontWeight: 600
      }}>
        {plain ? <span style={{ color: c.text }}>{credit}</span> : <a href={href} target="_blank" rel="noopener" onClick={onClick} style={{ color: c.text, textDecoration: "none" }}>
          {credit}
        </a>}
        {!plain && <a href={href} target="_blank" rel="noopener" onClick={onClick} style={{
          // A real button, readable and easy to tap, but only outlined: it comes last and never outshines the answer.
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 48,
          margin: "0.5rem 0",
          color: c.primary,
          fontSize: "1rem",
          fontWeight: 700,
          letterSpacing: "normal",
          textTransform: "none",
          padding: "0.6rem 1.6rem",
          borderRadius: "999px",
          border: `1.5px solid ${c.primary}`,
          textDecoration: "none"
        }}>
          Quero um convite assim →
        </a>}
        <div style={{ color: c.muted, fontSize: "0.65rem", fontWeight: 500, letterSpacing: "0.06em" }}>
          Feito com ❤ em Moçambique
        </div>
      </div>
    </footer>
  );
}
