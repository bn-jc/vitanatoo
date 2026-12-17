import { Heart, MailQuestion } from "lucide-react";
import { VITANA_URL } from "@/lib/site-url";

/**
 * 404 for a guest-facing invite link (`/{eventSlug}` or
 * `/{eventSlug}/{guestSlug}`) that doesn't resolve — a mistyped link, a
 * removed guest, an unpublished invitation. Rendered by
 * `src/app/[eventSlug]/not-found.tsx` in place of the root not-found page,
 * because whoever lands here is a guest, not the owner: no dashboard or
 * login links, nothing about which invitations exist. Like
 * `PersonalLinkPage`, it's static and never touches the database.
 */
export default function InviteNotFound() {
  return (
    <>
      <div className="mesh-bg" />
      <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2rem", padding: "2rem 1rem", textAlign: "center", position: "relative", zIndex: 1 }}>
        <div className="glass anim-up" style={{ maxWidth: 460, width: "100%", padding: "3rem 1.5rem 2.5rem", borderRadius: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.75rem" }}>
            <div className="brand-icon anim-float" style={{ width: "4rem", height: "4rem", borderRadius: "1.25rem" }}>
              <MailQuestion color="white" size={28} />
            </div>
          </div>

          <div style={{ display: "inline-flex", background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", borderRadius: "999px", padding: "0.35rem 1rem", fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: "1.25rem" }}>
            Erro 404
          </div>

          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(1.75rem, 7vw, 2.4rem)", fontWeight: 700, lineHeight: 1.15, marginBottom: "1rem" }}>
            Convite não encontrado
          </h1>

          <p style={{ color: "hsl(var(--fg2))", lineHeight: 1.7, maxWidth: 360, margin: "0 auto" }}>
            Não conseguimos encontrar este convite. Confirme que o link está completo, tal como o recebeu por WhatsApp, ou peça a quem o convidou que o envie novamente.
          </p>

          <div aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", marginTop: "2rem", color: "hsl(var(--p)/0.6)" }}>
            <span style={{ height: 1, width: 48, background: "currentColor" }} />
            <Heart size={14} fill="currentColor" />
            <span style={{ height: 1, width: 48, background: "currentColor" }} />
          </div>
        </div>

        <a href={VITANA_URL} style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", textDecoration: "underline" }}>
          Criado com Vitana.rsvp
        </a>
      </main>
    </>
  );
}
