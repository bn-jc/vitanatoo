"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Loader2, Plus, X } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import PhotoFailed from "./PhotoFailed";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { useCoverPhoto } from "@/hooks/useCoverPhoto";
import { ESSENTIALS_ASIDE } from "@/lib/idea-timing";
import { essentialHref, essentialReason, type Idea } from "@/lib/invitation-ideas";
import { saveInvitationResult, type Invitation } from "@/lib/invitations";
import { trackIdea } from "@/lib/posthog-client";
import { invitePreviewPath } from "@/lib/preview-link";

interface EssentialsCardProps {
  inv: Invitation;
  /** `essentialIdeas()`: all of them while any is missing, none once they're all there. */
  essentials: Idea[];
  onSaved: (inv: Invitation) => void;
  onDismiss: () => void;
}

/**
 * The few things that make the invitation theirs, together, right after the
 * next step, until they're done or put aside. What can be done here is (the
 * cover photo, the balloons); the others open where they're filled in.
 */
export default function EssentialsCard({ inv, essentials, onSaved, onDismiss }: EssentialsCardProps) {
  const { success, error } = useToast();
  const [saving, setSaving] = useState<string | null>(null);
  const cover = useCoverPhoto(inv, onSaved, () => {
    trackIdea("cover-photo", "turned_on");
    success("Foto de capa adicionada. Toque nela para a ajustar.");
  });
  // Said once, when the last one is done from here.
  const [following, setFollowing] = useState(false);
  if (essentials.length > 0 && !following) setFollowing(true);
  if (essentials.length === 0 && !following) return null;

  const turnOn = async (idea: Idea) => {
    setSaving(idea.id);
    const saved = await saveInvitationResult({ id: inv.id, ...idea.turnOn });
    setSaving(null);
    if ("error" in saved) return error(saved.error);
    trackIdea(idea.id, "turned_on");
    success(`${idea.title}: ligado. Pode mudar em Editar.`);
    onSaved({ ...inv, ...saved.invitation });
  };

  const dismiss = <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={essentials.length ? "Não sugerir isto" : "Fechar"} title={essentials.length ? "Não sugerir" : "Fechar"} onClick={() => { if (essentials.length) trackIdea(ESSENTIALS_ASIDE, "dismissed"); setFollowing(false); onDismiss(); document.querySelector("main")?.focus({ preventScroll: true }); }}><X size={15} /></button>;

  if (essentials.length === 0) {
    return (
      <section className="auth-card ideas essentials" aria-label="O convite está completo">
        <div className="ideas-first" role="status">
          <div>
            <h2 className="ideas-title">Que bonito que ficou!</h2>
            <p>O convite já tem tudo o que os convidados vão querer ver.</p>
          </div>
          {dismiss}
        </div>
        <Link href={invitePreviewPath(inv)} target="_blank" className="btn btn-ghost essentials-view"><ExternalLink size={15} /> Ver como ficou</Link>
      </section>
    );
  }

  const chip = (idea: Idea) => {
    if (idea.on) return <Link href={idea.href} className="idea-chip on" title={idea.text}>{idea.id === "cover-photo" ? <img src={inv.splashImage} alt="Já tem:" style={{ objectPosition: coverPhotoPosition(inv) }} /> : <Check size={13} strokeWidth={3} aria-label="Já tem:" />} {idea.title}</Link>;
    const uploading = idea.id === "cover-photo" && cover.busy;
    const content = <>{uploading || saving === idea.id ? <Loader2 className="spin" size={14} /> : <Plus size={14} aria-hidden="true" />} {uploading ? `A enviar${cover.progress ? ` ${cover.progress}%` : "…"}` : idea.id === "cover-photo" && cover.failed ? "Tentar de novo" : idea.title}</>;
    const onClick = idea.id === "cover-photo" ? cover.choose : idea.turnOn && (() => turnOn(idea));
    return onClick
      ? <button type="button" className="idea-chip" title={idea.text} disabled={uploading || saving !== null} onClick={onClick}>{content}</button>
      : <Link href={essentialHref(idea)} className="idea-chip" title={idea.text} onClick={() => trackIdea(idea.id, "opened")}>{content}</Link>;
  };

  return (
    <section className="auth-card ideas essentials" aria-label="Para o convite ficar ainda mais bonito">
      <div className="ideas-first">
        <div>
          <h2 className="ideas-title">Para o convite ficar ainda mais bonito</h2>
          <p>{essentialReason(inv, essentials)}</p>
        </div>
        {dismiss}
      </div>
      <input {...cover.input} />
      <p role="status" className="only-heard">{cover.busy ? "A enviar a foto de capa." : ""}</p>
      <ul className="ideas-first-list">{essentials.map((idea) => <li key={idea.id}>{chip(idea)}</li>)}</ul>
      <PhotoFailed reason={cover.failed} />
    </section>
  );
}
