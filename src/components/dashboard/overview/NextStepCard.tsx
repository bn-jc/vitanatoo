"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Send, UserPlus, MessageSquare } from "lucide-react";
import type { Invitation, Guest } from "@/lib/invitations";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import { isMissingPlace } from "@/lib/event-place";
import { daysUntil } from "@/lib/dashboard-home";
import PlaceStep from "./PlaceStep";
import { getGuestMessageBucket } from "@/lib/guests/messageTemplates";

export type NextStep =
  | { kind: "add-place" }
  | { kind: "add-guests" }
  | { kind: "publish" }
  | { kind: "send-invites"; count: number }
  | { kind: "more-guests"; count: number };

/** With so few guests, all sent theirs, the list is more likely just begun than finished. */
const FEW_GUESTS = 10;

/**
 * The one thing the couple should do next to get the invitation out, in the
 * order it has to happen: the place first, unless invitations are already going
 * out or they put it off (`placeLater`), then guests, then publish (guest links don't open
 * while it's a draft), then send. Then, with only a few guests, the rest of them,
 * unless they said these are all (`allGuests`). Null after that.
 */
export function getNextStep(inv: Pick<Invitation, "status" | "location" | "programItems" | "eventDate">, guests: Guest[], placeLater = false, allGuests = false): NextStep | null {
  const sent = guests.some((g) => getGuestMessageBucket(g) !== "NOT_SENT");
  if (!placeLater && !sent && isMissingPlace(inv)) return { kind: "add-place" };
  if (guests.length === 0) return { kind: "add-guests" };
  if (inv.status !== "PUBLISHED") return { kind: "publish" };
  const notSent = guests.filter((g) => getGuestMessageBucket(g) === "NOT_SENT").length;
  if (notSent > 0) return { kind: "send-invites", count: notSent };
  if (!allGuests && guests.length < FEW_GUESTS && (daysUntil(inv.eventDate) ?? 1) > 0) return { kind: "more-guests", count: guests.length };
  return null;
}

/** "Já são todos", kept in the browser. */
const allGuestsKey = (id: string) => `vitana.allGuests.${id}`;
const saidAllGuests = (id: string) => {
  try {
    return localStorage.getItem(allGuestsKey(id)) !== null;
  } catch {
    return false;
  }
};

interface NextStepCardProps {
  inv: Invitation;
  guests: Guest[];
  id: string;
  onPublish: () => void;
  onSaved: (inv: Invitation) => void;
}

export default function NextStepCard({ inv, guests, id, onPublish, onSaved }: NextStepCardProps) {
  const byHand = isFreeEvent(useInstance().mode, inv);
  const [placeLater, setPlaceLater] = useState(false);
  const [allGuests, setAllGuests] = useState(() => saidAllGuests(id));
  const step = getNextStep(inv, guests, placeLater, allGuests);
  if (!step) return null;
  if (step.kind === "add-place") return <PlaceStep inv={inv} onSaved={onSaved} onLater={() => setPlaceLater(true)} />;

  const content = {
    "add-guests": {
      icon: UserPlus,
      title: "Adicione os seus convidados",
      text: "Cada convidado recebe um link pessoal para confirmar a presença. Pode adicioná-los um a um ou importar uma lista do Excel.",
      action: "Adicionar convidados",
      href: `/dashboard/${id}/guests`,
    },
    publish: {
      icon: Send,
      title: "Publique o convite",
      text: "Enquanto for rascunho, os links dos convidados não abrem. Reveja o convite e publique quando estiver pronto.",
      action: "Publicar convite",
      href: null,
    },
    "send-invites": {
      icon: MessageSquare,
      title: step.kind === "send-invites" && step.count === 1 ? "Falta enviar 1 convite" : `Faltam enviar ${step.kind === "send-invites" ? step.count : 0} convites`,
      text: byHand
        ? "Em cada convidado, toque em Enviar: abre o seu WhatsApp com a mensagem e o link pessoal já escritos."
        : "Envie a cada convidado o seu link pessoal por WhatsApp, de uma só vez ou um a um.",
      action: "Enviar convites",
      href: `/dashboard/${id}/guests?section=broadcast`,
    },
    "more-guests": {
      icon: UserPlus,
      title: "Junte os outros convidados",
      text: step.kind === "more-guests" && step.count === 1 ? "O primeiro convite já seguiu. Adicione os restantes um a um ou de uma lista do Excel." : `Já seguiram ${step.kind === "more-guests" ? step.count : 0} convites. Adicione os restantes um a um ou de uma lista do Excel.`,
      action: "Adicionar convidados",
      href: `/dashboard/${id}/guests`,
    },
  }[step.kind];
  const Icon = content.icon;

  return (
    <div className="next-step-card glass" role="region" aria-label="Próximo passo">
      <div className="next-step-icon"><Icon size={20} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span className="next-step-eyebrow">Próximo passo</span>
        <h3 className="next-step-title">{content.title}</h3>
        <p className="next-step-text">{content.text}</p>
      </div>
      {content.href ? (
        <>
          <Link href={content.href} className="btn btn-primary next-step-action" style={{ color: "white" }}>
            {content.action} <ArrowRight size={16} />
          </Link>
          {step.kind === "more-guests" && (
            <button type="button" className="btn btn-ghost next-step-action" onClick={() => {
              setAllGuests(true);
              try { localStorage.setItem(allGuestsKey(id), "1"); } catch { /* Asked again next time. */ }
            }}>
              Já são todos
            </button>
          )}
        </>
      ) : (
        <button type="button" className="btn btn-primary next-step-action" style={{ color: "white" }} onClick={onPublish}>
          {content.action} <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
