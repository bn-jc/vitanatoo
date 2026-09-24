import { Heart } from "lucide-react";
import { VITANA_URL } from "@/lib/site-url";

/**
 * Root page of a couple's instance (`<couple>.vitana.rsvp/`,
 * INSTANCE_MODE=couple). Guests always arrive via their personal
 * `/{eventSlug}/{guestSlug}` link, so this only has to say so — Vitana
 * branding, that message, and a link to the brand site. Deliberately
 * nothing else (no couple names, dates, photos, login link): an instance can
 * hold several invitations, so there's no single one this page could stand
 * for, and someone guessing the subdomain shouldn't learn anything. Static —
 * never touches the database. The owner goes to /login directly.
 */
export default function PersonalLinkPage() {
  return (
    <>
      <div className="mesh-bg" />
      <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2rem", padding: "2rem 1rem", textAlign: "center" }}>
        <div className="brand" style={{ justifyContent: "center" }}>
          <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
          <span className="brand-name">Vitana.rsvp</span>
        </div>

        <div className="glass" style={{ maxWidth: 440, width: "100%", padding: "2rem 1.5rem", borderRadius: "1.25rem" }}>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 700, marginBottom: "0.75rem" }}>
            Este convite é pessoal
          </h1>
          <p style={{ color: "hsl(var(--fg2))", lineHeight: 1.7 }}>
            Use o link que recebeu por WhatsApp para abrir o seu convite.
          </p>
        </div>

        <a href={VITANA_URL} style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", textDecoration: "underline" }}>
          Criado com Vitana.rsvp
        </a>
      </main>
    </>
  );
}
