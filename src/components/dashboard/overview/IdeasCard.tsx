"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell, BookHeart, BookOpen, Check, ChevronDown, FileDown, Flower2, Gift, Hand, HeartHandshake, Image as ImageIcon, ImagePlus,
  Images, LayoutGrid, Loader2, Lock, MailCheck, Music, PartyPopper, PenLine, Printer, Quote, Send, Shirt, StickyNote, UserPlus, Users, Video, X, type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { useInstance } from "@/lib/InstanceContext";
import { IDEA_GROUPS, invitationIdeas, suggestedIdeas, type Idea, type IdeaId } from "@/lib/invitation-ideas";
import { saveInvitationResult, type Guest, type Invitation } from "@/lib/invitations";
import { trackIdea } from "@/lib/posthog-client";
import { getTemplate } from "@/lib/templates";
import { planNoticeHref } from "./PlanNotice";

const ICONS: Record<IdeaId, LucideIcon> = {
  "cover-photo": ImagePlus, music: Music, balloons: PartyPopper, petals: Flower2, story: BookHeart, gallery: Images, registry: Gift,
  "program-note": StickyNote, "dress-code": Shirt, "couple-note": PenLine, video: Video, verse: Quote, parents: HeartHandshake,
  "closing-photo": ImageIcon, mural: BookOpen, rsvp: MailCheck, "attending-count": Hand, "companion-names": UserPlus, "rsvp-reply": Send,
  "rsvp-reminder": Bell, whatsapp: Send, tables: LayoutGrid, "invite-image": Printer, "thank-you": HeartHandshake, keepsake: FileDown,
};
/** These are things to go and use, not to switch on. */
const TO_USE: readonly IdeaId[] = ["invite-image", "keepsake"];

const storageKey = (invitationId: string) => `vitana.ideasPutAside.${invitationId}`;
function readPutAside(invitationId: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(invitationId)) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * "Dê mais vida ao convite": how the owner learns what Vitana can do. Two
 * suggestions that suit this event right now (src/lib/invitation-ideas.ts),
 * each gone once it's on or put aside, and, opened, the names of everything
 * there is. Kept short on purpose: a long page of advice tires people.
 */
export default function IdeasCard({ inv, guests, onSaved }: { inv: Invitation; guests: Guest[]; onSaved: (inv: Invitation) => void }) {
  const { mode } = useInstance();
  const { success, error } = useToast();
  // Null until this browser's own list is read, so nothing put aside flashes by.
  const [putAside, setPutAside] = useState<string[] | null>(null);
  const [all, setAll] = useState(false);
  const [saving, setSaving] = useState<IdeaId | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPutAside(readPutAside(inv.id));
  }, [inv.id]);
  if (!putAside) return null;

  const ideas = invitationIdeas(inv, guests, mode);
  const suggested = suggestedIdeas(ideas, putAside);
  const { colors } = getTemplate(inv.templateId || "onyx");

  const dismiss = (idea: Idea) => {
    const next = [...putAside, idea.id];
    setPutAside(next);
    trackIdea(idea.id, "dismissed");
    try {
      localStorage.setItem(storageKey(inv.id), JSON.stringify(next));
    } catch {
      // Storage is off: put aside until the page is opened again.
    }
  };

  const turnOn = async (idea: Idea) => {
    setSaving(idea.id);
    const saved = await saveInvitationResult({ ...inv, ...idea.turnOn });
    setSaving(null);
    if ("error" in saved) return error(saved.error);
    trackIdea(idea.id, "turned_on");
    success(`${idea.title}: ligado. Pode mudar em Editar.`);
    onSaved(saved.invitation);
  };

  const action = (idea: Idea) => {
    const className = "btn btn-ghost btn-sm idea-action";
    // A plain link: it's on this same page, and opens the notice through the address's #.
    if (idea.locked) return <a href={planNoticeHref(inv.id)} className={className} aria-label={`Ver planos: ${idea.title}`} onClick={() => trackIdea(idea.id, "plans")}>Ver planos</a>;
    if (idea.turnOn) {
      return (
        <button type="button" className={className} aria-label={`Ligar: ${idea.title}`} disabled={saving !== null} onClick={() => turnOn(idea)}>
          {saving === idea.id && <Loader2 className="spin" size={14} />} Ligar
        </button>
      );
    }
    const label = TO_USE.includes(idea.id) ? "Ver" : "Adicionar";
    return <Link href={idea.href} className={className} aria-label={`${label}: ${idea.title}`} onClick={() => trackIdea(idea.id, "opened")}>{label}</Link>;
  };

  const row = (idea: Idea) => {
    const Icon = ICONS[idea.id];
    return (
      <li key={idea.id} className="idea">
        <span className="idea-icon" aria-hidden="true" style={{ background: colors.bg, color: colors.primary }}><Icon size={20} /></span>
        <div className="idea-text">
          <h4>
            {idea.title}
            {idea.locked && <span className="idea-tag">Plano pago</span>}
          </h4>
          <p>{idea.text}</p>
        </div>
        {action(idea)}
        <button type="button" className="btn btn-ghost btn-sm btn-icon idea-dismiss" aria-label={`Não sugerir: ${idea.title}`} title="Não sugerir" onClick={() => dismiss(idea)}><X size={15} /></button>
      </li>
    );
  };

  // Only its name: the whole list is for finding something, not for reading.
  const chip = (idea: Idea) => {
    const content = <>{idea.on ? <Check size={13} strokeWidth={3} aria-label="Já tem:" /> : idea.locked && <Lock size={12} aria-label="Plano pago:" />} {idea.title}</>;
    const props = { className: `idea-chip${idea.on ? " on" : ""}`, title: idea.text, onClick: () => trackIdea(idea.id, idea.locked ? "plans" : "opened") };
    return <li key={idea.id}>{idea.locked ? <a href={planNoticeHref(inv.id)} {...props}>{content}</a> : <Link href={idea.href} {...props}>{content}</Link>}</li>;
  };

  return (
    <section className="auth-card ideas" aria-labelledby="ideas-title">
      <h3 id="ideas-title" className="ideas-title">Dê mais vida ao convite</h3>
      {suggested.length > 0
        ? <ul className="ideas-list">{suggested.map(row)}</ul>
        : <p className="ideas-none">Por agora não temos mais sugestões.</p>}
      {all && (
        <div className="ideas-all">
          {IDEA_GROUPS.map((group) => (
            // Sharing a name, opening one closes the other.
            <details key={group} name="ideas">
              <summary>{group} <ChevronDown size={16} aria-hidden="true" /></summary>
              <ul>{ideas.filter((idea) => idea.group === group).map(chip)}</ul>
            </details>
          ))}
          <p className="ideas-key">
            <span><Check size={13} strokeWidth={3} /> Já tem</span>
            {ideas.some((idea) => idea.locked) && <span><Lock size={12} /> Plano pago</span>}
          </p>
        </div>
      )}
      <button type="button" className="ideas-more" aria-expanded={all} onClick={() => { if (!all) trackIdea("all", "opened"); setAll(!all); }}>
        {all ? "Fechar" : "Ver tudo o que pode ter"} <ChevronDown size={16} style={{ transform: all ? "rotate(180deg)" : undefined }} />
      </button>
    </section>
  );
}
