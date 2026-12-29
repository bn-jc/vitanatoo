"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Plus } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { useLeaveSettings } from "@/hooks/settings/useLeaveSettings";
import { useToast } from "@/components/ui/Toast";
import { coverReveal } from "@/lib/cover-focus";
import { warmFaceDetector } from "@/lib/face-detect";
import { trackIdea } from "@/lib/posthog-client";
import { invitePreviewPath } from "@/lib/preview-link";
import { useInstance } from "@/lib/InstanceContext";
import { essentialHref, essentialIdeas, FROM_IDEA, invitationIdeas, type Idea } from "@/lib/invitation-ideas";

/**
 * After following one of the dashboard's recommendations (IdeasCard) into the
 * settings: the way to the next one still missing, without going back and
 * down the dashboard each time. Only while they're following them.
 */
export default function EssentialsNext() {
  const { id } = useParams<{ id: string }>();
  const { mode } = useInstance();
  const current = useSearchParams()?.get(FROM_IDEA);
  const { inv, updateInv, uploading, uploadProgress, handleFileSelect } = useSettingsContext();
  const { success } = useToast();
  const [sent, setSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const leave = useLeaveSettings();
  if (!inv || !current) return null;

  const essentials = essentialIdeas(inv, invitationIdeas(inv, [], mode));
  const at = essentials.findIndex((idea) => idea.id === current);
  // The one after this, going round to any skipped before it.
  const next = [...essentials.slice(at + 1), ...essentials.slice(0, Math.max(at, 0))].find((idea) => !idea.on);
  // The photo and the balloons are done from here: their options are far down their page.
  // Still missing after sending it: it failed, and the message has gone by.
  const action = (idea: Idea) => {
    if (idea.id === "cover-photo") {
      const busy = uploading === "splashImage";
      return (
        <button type="button" className="btn btn-ghost" disabled={!!uploading} onClick={() => { warmFaceDetector(); fileRef.current?.click(); }}>
          {busy ? <><Loader2 className="spin" size={15} /> A enviar{uploadProgress ? ` ${uploadProgress}%` : "…"}</> : <>{sent ? "Tentar de novo" : `Seguinte: ${idea.title}`} <ImagePlus size={15} /></>}
        </button>
      );
    }
    if (idea.turnOn) {
      return (
        <button type="button" className="btn btn-ghost" onClick={() => { updateInv(idea.turnOn!); trackIdea(idea.id, "turned_on"); success(`${idea.title}: ligado. Pode mudar em Capa & Aspeto.`); }}>
          <Plus size={15} /> Ligar: {idea.title}
        </button>
      );
    }
    return <Link href={essentialHref(idea)} className="btn btn-ghost">Seguinte: {idea.title} <ArrowRight size={15} /></Link>;
  };
  const home = `/dashboard/${id}`;
  return (
    <div className="essentials-next" role="region" aria-label="Para o convite ficar ainda mais bonito">
      <Link href={home} className="essentials-next-home" aria-label="Voltar ao Início" onClick={(e) => leave(e, home)}><ArrowLeft size={15} aria-hidden="true" /> <span>Voltar ao</span> Início</Link>
      {next
        ? action(next)
        : essentials.length === 0 && (
          <>
            <span className="essentials-next-done"><Check size={16} strokeWidth={3} aria-hidden="true" /> Está tudo!</span>
            <Link href={invitePreviewPath(inv)} target="_blank" className="btn btn-ghost">Ver convite</Link>
          </>
        )}
      <input ref={fileRef} type="file" accept="image/*" aria-label="Foto de capa" hidden onChange={(e) => { if (!e.target.files?.length) return; setSent(true); updateInv(coverReveal(inv)); handleFileSelect(e, "splashImage"); }} />
    </div>
  );
}
