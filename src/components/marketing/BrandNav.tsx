import Link from "next/link";
import { Heart } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import SalesContactLink from "@/components/marketing/SalesContactLink";

/** What the contact button says: where it goes, as a verb and an object. */
export function contactLabel(contactUrl: string): string {
  return contactUrl.startsWith("mailto:") ? "Enviar-nos um email" : "Falar no WhatsApp";
}

const linkStyle = { display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 0.25rem", fontSize: "0.9rem", fontWeight: 600, color: "hsl(var(--fg2))", textDecoration: "none" } as const;

/**
 * The brand pages' top bar (the landing page and /demos): the brand, the
 * theme toggle and, on the brand site, the one way in, named as the page's
 * own buttons name it: "Entrar"/"Criar o meu convite" on `platform`,
 * "Falar no WhatsApp" (or the email version) with a sales contact set.
 * `homeHref` is where the brand leads: "/" on the brand site, the dashboard on
 * a couple's instance (whose "/" is only the personal-link page). `pricesHref`:
 * the prices, on the landing page that has them. Where the landing page pins
 * its action to the bottom of a phone (StickyContactBar), globals.css leaves
 * the button here out, so there are never two of the same.
 */
export default function BrandNav({ contactUrl, selfService, homeHref = "/", pricesHref }: { contactUrl: string | null; selfService: boolean; homeHref?: string; pricesHref?: string }) {
  return (
    <nav className={selfService ? "nav nav-self" : "nav"}>
      {selfService && (
        // Room for "Entrar" and "Criar o meu convite" on a narrow phone: the heart alone stands for the brand. Where the
        // button is pinned to the bottom instead (StickyContactBar), the name fits on all but the narrowest.
        <style dangerouslySetInnerHTML={{ __html: "@media (max-width: 440px) { html:not(:has(.sticky-contact-bar)) .nav-self .brand-name { display: none; } html:not(:has(.sticky-contact-bar)) .nav-self .brand, .nav-self .brand-icon { flex-shrink: 0; } } @media (max-width: 350px) { .nav-self .brand-name { display: none; } } @media (max-width: 360px) { .nav-self .nav-actions { gap: 0.4rem !important; } .nav-self .nav-cta { padding: 0.55rem 0.8rem !important; font-size: 0.8rem !important; } }" }} />
      )}
      <div className="nav-inner">
        <Link href={homeHref} className="brand">
          <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
          <span className="brand-name">Vitana.rsvp</span>
        </Link>
        <div className="nav-actions">
          <ThemeToggle />
          {selfService ? (
            <>
              <div className="nav-divider" />
              {pricesHref && <a href={pricesHref} style={linkStyle}>Preços</a>}
              <Link href="/login" style={linkStyle}>Entrar</Link>
              <Link href="/criar-convite" className="nav-cta">Criar o meu convite</Link>
            </>
          ) : contactUrl && (
            <>
              <div className="nav-divider" />
              <SalesContactLink href={contactUrl} placement="nav" className="nav-cta">
                {contactLabel(contactUrl)}
              </SalesContactLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
