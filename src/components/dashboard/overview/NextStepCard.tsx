"use client";
import Link from "next/link";
import { ArrowRight, Send, UserPlus, MessageSquare } from "lucide-react";
import type { Invitation, Guest } from "@/lib/invitations";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import { getGuestMessageBucket } from "@/lib/guests/messageTemplates";

export type NextStep =
  | { kind: "add-guests" }
  | { kind: "publish" }
  | { kind: "send-invites"; count: number };

/**
 * The one thing the couple should do next to get the invitation out, in the
 * order it has to happen: guests first, then publish (guest links don't open
 * while it's a draft), then send. Null once everyone has been sent theirs.
 */
export function getNextStep(inv: Pick<Invitation, "status">, guests: Guest[]): NextStep | null {
  if (guests.length === 0) return { kind: "add-guests" };
  if (inv.status !== "PUBLISHED") return { kind: "publish" };
  const notSent = guests.filter((g) => getGuestMessageBucket(g) === "NOT_SENT").length;
  if (notSent > 0) return { kind: "send-invites", count: notSent };
  return null;
}

interface NextStepCardProps {
  inv: Invitation;
  guests: Guest[];
  id: string;
  onPublish: () => void;
}

export default function NextStepCard({ inv, guests, id, onPublish }: NextStepCardProps) {
  const byHand = isFreeEvent(useInstance().mode, inv);
  const step = getNextStep(inv, guests);
  if (!step) return null;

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
        <Link href={content.href} className="btn btn-primary next-step-action" style={{ color: "white" }}>
          {content.action} <ArrowRight size={16} />
        </Link>
      ) : (
        <button type="button" className="btn btn-primary next-step-action" style={{ color: "white" }} onClick={onPublish}>
          {content.action} <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
