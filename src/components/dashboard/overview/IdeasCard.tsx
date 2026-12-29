"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell, BookHeart, BookOpen, CalendarClock, Check, ChevronDown, FileDown, Flower2, Gift, Hand, HeartHandshake, Image as ImageIcon, ImagePlus,
  Images, LayoutGrid, Loader2, Lock, MailCheck, MailOpen, Music, Palette, PartyPopper, PenLine, Plus, Printer, Quote, Send, Shirt, StickyNote, UserPlus, Users, Video, X, type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { useInstance } from "@/lib/InstanceContext";
import { IDEA_GROUPS, invitationIdeas, essentialHref, essentialReason, type Idea, type IdeaId } from "@/lib/invitation-ideas";
import { saveInvitationResult, type Guest, type Invitation } from "@/lib/invitations";
import { isMissingPlace } from "@/lib/event-place";
import { ESSENTIALS_ASIDE, ideaForNow, readIdeaTiming, recommendedEssentials, saveIdeaTiming } from "@/lib/idea-timing";
import { trackIdea } from "@/lib/posthog-client";
import { getTemplate } from "@/lib/templates";
import { planNoticeHref } from "./PlanNotice";

const ICONS: Record<IdeaId, LucideIcon> = {
  opening: MailOpen, colours: Palette, deadline: CalendarClock, "cover-photo": ImagePlus, "couple-photos": Users, hosts: HeartHandshake, music: Music, balloons: PartyPopper, petals: Flower2, story: BookHeart, gallery: Images, registry: Gift,
  "program-note": StickyNote, "dress-code": Shirt, "couple-note": PenLine, video: Video, verse: Quote, parents: HeartHandshake,
  "closing-photo": ImageIcon, mural: BookOpen, rsvp: MailCheck, "attending-count": Hand, "companion-names": UserPlus, "rsvp-reply": Send,
  "rsvp-reminder": Bell, whatsapp: Send, tables: LayoutGrid, "invite-image": Printer, "thank-you": HeartHandshake, keepsake: FileDown,
};
/** These are things to go and use, not to switch on. */
const TO_USE: readonly IdeaId[] = ["invite-image", "keepsake"];

/**
 * "Dê mais vida ao convite": how the owner learns what Vitana can do, and
 * that what the template chose can be changed. One suggestion that suits this
 * event (src/lib/invitation-ideas.ts), now and then (src/lib/idea-timing.ts),
 * and, opened, the names of everything there is. Between suggestions only the
 * link to that is left. First come the few things that make the
 * invitation theirs, together, until they're done or put aside. Kept short on purpose: a page of advice tires people.
 */
export default function IdeasCard({ inv, guests, onSaved }: { inv: Invitation; guests: Guest[]; onSaved: (inv: Invitation) => void }) {
  const { mode } = useInstance();
  const { success, error } = useToast();
  const [idea, setIdea] = useState<Idea | null>(null);
  const [essentials, setEssentials] = useState<Idea[]>([]);
  const [all, setAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const ideas = useMemo(() => invitationIdeas(inv, guests, mode), [inv, guests, mode]);
  // The place comes first (PlaceStep): nothing else is suggested beside it.
  const settled = !isMissingPlace(inv) || guests.length > 0;
  useEffect(() => {
    if (!settled) return;
    // What this browser remembers is only known after mounting.
    const first = recommendedEssentials(inv, mode, ideas);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEssentials(first);
    if (first.length > 0) return setIdea(null);
    const now = ideaForNow(readIdeaTiming(inv.id), ideas, Date.now());
    saveIdeaTiming(inv.id, now.timing);
    setIdea(now.idea);
  }, [inv, ideas, settled, mode]);

  const { colors } = getTemplate(inv.templateId || "onyx");

  const dismiss = (idea: Idea) => {
    const timing = readIdeaTiming(inv.id);
    saveIdeaTiming(inv.id, { ...timing, putAside: [...timing.putAside, idea.id] });
    setIdea(null);
    trackIdea(idea.id, "dismissed");
  };

  const dismissEssentials = () => {
    const timing = readIdeaTiming(inv.id);
    saveIdeaTiming(inv.id, { ...timing, putAside: [...timing.putAside, ESSENTIALS_ASIDE] });
    setEssentials([]);
    trackIdea(ESSENTIALS_ASIDE, "dismissed");
  };

  const turnOn = async (idea: Idea) => {
    setSaving(true);
    const saved = await saveInvitationResult({ ...inv, ...idea.turnOn });
    setSaving(false);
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
        <button type="button" className={className} aria-label={`Ligar: ${idea.title}`} disabled={saving} onClick={() => turnOn(idea)}>
          {saving && <Loader2 className="spin" size={14} />} Ligar
        </button>
      );
    }
    const label = idea.tip ? "Mudar" : TO_USE.includes(idea.id) ? "Ver" : "Adicionar";
    return <Link href={idea.href} className={className} aria-label={`${label}: ${idea.title}`} onClick={() => trackIdea(idea.id, "opened")}>{label}</Link>;
  };

  const row = (idea: Idea) => {
    const Icon = ICONS[idea.id];
    return (
      <div className="idea">
        <span className="idea-icon" aria-hidden="true" style={{ background: colors.bg, color: colors.primary }}><Icon size={20} /></span>
        <div className="idea-text">
          <h3>
            {idea.title}
            {idea.locked && <span className="idea-tag">Plano pago</span>}
          </h3>
          <p>{idea.text}</p>
        </div>
        {action(idea)}
        <button type="button" className="btn btn-ghost btn-sm btn-icon idea-dismiss" aria-label={`Não sugerir: ${idea.title}`} title="Não sugerir" onClick={() => dismiss(idea)}><X size={15} /></button>
      </div>
    );
  };

  // Only its name: the whole list is for finding something, not for reading.
  const chip = (idea: Idea, first = false) => {
    const content = <>{idea.on ? <Check size={13} strokeWidth={3} aria-label="Já tem:" /> : idea.locked && <Lock size={12} aria-label="Plano pago:" />}{first && !idea.on && <Plus size={14} aria-hidden="true" />} {idea.title}</>;
    const props = { className: `idea-chip${idea.on ? " on" : ""}`, title: idea.text, onClick: () => trackIdea(idea.id, idea.locked ? "plans" : "opened") };
    if (first && idea.turnOn && !idea.on) return <li key={idea.id}><button type="button" className="idea-chip" disabled={saving} onClick={() => turnOn(idea)}>{saving ? <Loader2 className="spin" size={14} /> : <Plus size={14} aria-hidden="true" />} {idea.title}</button></li>;
    return <li key={idea.id}>{idea.locked ? <a href={planNoticeHref(inv.id)} {...props}>{content}</a> : <Link href={first ? essentialHref(idea) : idea.href} {...props}>{content}</Link>}</li>;
  };

  return (
    <section className={`auth-card ideas${idea || essentials.length > 0 ? "" : " ideas-resting"}`} aria-label="Dê mais vida ao convite">
      {idea && <h2 className="ideas-title">{idea.tip ? "Sabia que pode mudar?" : "Dê mais vida ao convite"}</h2>}
      {idea && row(idea)}
      {essentials.length > 0 && (
        <>
          <div className="ideas-first">
            <div>
              <h2 className="ideas-title">Para o convite ficar ainda mais bonito</h2>
              <p>{essentialReason(inv, essentials)}</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Não sugerir isto" title="Não sugerir" onClick={dismissEssentials}><X size={15} /></button>
          </div>
          <ul className="ideas-first-list">{essentials.map((idea) => chip(idea, true))}</ul>
        </>
      )}
      {all && (
        <div className="ideas-all">
          {IDEA_GROUPS.map((group) => (
            // Sharing a name, opening one closes the other.
            <details key={group} name="ideas">
              <summary>{group} <ChevronDown size={16} aria-hidden="true" /></summary>
              <ul>{ideas.filter((idea) => idea.group === group).map((idea) => chip(idea))}</ul>
            </details>
          ))}
          <p className="ideas-key">
            <span><Check size={13} strokeWidth={3} /> Já tem</span>
            {ideas.some((idea) => idea.locked) && <span><Lock size={12} /> Plano pago</span>}
          </p>
        </div>
      )}
      <button type="button" className="ideas-more" aria-expanded={all} onClick={() => { if (!all) trackIdea("all", "opened"); setAll(!all); }}>
        {all ? "Fechar" : "Ver tudo o que o convite pode ter"} <ChevronDown size={16} style={{ transform: all ? "rotate(180deg)" : undefined }} />
      </button>
    </section>
  );
}
