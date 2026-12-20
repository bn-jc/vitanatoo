import Link from "next/link";
import Image from "next/image";
import { Reply, ExternalLink } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { coupleInitials, formatCoupleFirstNames } from "@/lib/couple-names";
import { inviteTemplate } from "@/lib/whatsapp-templates";

/** The demo the hero shows: its share image, its programme, its link. */
export const HERO_DEMO_SLUG = "demo-marfim";

/** The sample guest the message is addressed to (a couple of two). */
const HERO_GUEST = { id: "hero", name: "Ana Silva", slug: "ana-silva", count: 2 };

/**
 * The invitation exactly as a guest receives it on WhatsApp, for the landing
 * page's hero: the approved vitana_convite_casamento template filled by the
 * same inviteTemplate() that sends it, from the demo's own data, under that
 * demo's own share image (/og/demo-marfim) as the header. So the hero shows
 * the product itself, and can never drift from the real message. The two
 * quick replies are the labels in docs/whatsapp-birthday-templates.md.
 */
export function heroInviteMessage(): string {
  const inv = DEMO_INVITATIONS[HERO_DEMO_SLUG];
  return inviteTemplate(inv, HERO_GUEST, `/${HERO_DEMO_SLUG}`).preview;
}

/** What shows before "Ler mais": the greeting and the invitation itself (the
 * first two paragraphs), the way WhatsApp folds a long message. */
function folded(message: string): string {
  return message.split("\n\n").slice(0, 2).join("\n\n");
}

/** The message's text with its links drawn as WhatsApp draws them. */
function withLinks(text: string) {
  return text.split(/(https?:\/\/\S+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? <span key={i} className="wa-link">{part}</span> : part
  );
}

/**
 * `sharedNumber`: on the shared app (platform) the invitation comes from the
 * Vitana number, so the chat is with Vitana.rsvp, not with the couple.
 */
export default function HeroWhatsAppMessage({ sharedNumber = false }: { sharedNumber?: boolean }) {
  const inv = DEMO_INVITATIONS[HERO_DEMO_SLUG];
  const names = formatCoupleFirstNames(inv);
  return (
    <Link
      href={`/${HERO_DEMO_SLUG}`}
      className="wa-mock"
      aria-label={`O convite de ${names} como chega a cada convidado por WhatsApp, com os botões para confirmar a presença. Abrir o convite de exemplo.`}
    >
      <div aria-hidden="true">
        <div className="wa-head">
          <span className="wa-avatar">{sharedNumber ? "V" : coupleInitials(inv).join("")}</span>
          <span className="wa-name">{sharedNumber ? "Vitana.rsvp" : names}</span>
        </div>
        <div className="wa-chat">
          <span className="wa-day">Hoje</span>
          <div className="wa-bubble">
            <Image className="wa-img" src={`/og/${HERO_DEMO_SLUG}`} alt="" width={1200} height={630} unoptimized priority />
            <p className="wa-text">{withLinks(folded(heroInviteMessage()))}</p>
            <div className="wa-meta">
              <span className="wa-more">Ler mais</span>
              <span className="wa-time">10:24</span>
            </div>
            <div className="wa-buttons">
              <span><Reply size={16} />Confirmar presença</span>
              <span><Reply size={16} />Não poderei ir</span>
              <span><ExternalLink size={15} />Ver convite</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
