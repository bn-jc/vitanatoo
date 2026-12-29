"use client";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { useLeaveSettings } from "@/hooks/settings/useLeaveSettings";
import { useInstance } from "@/lib/InstanceContext";
import { essentialHref, essentialIdeas, FROM_IDEA, invitationIdeas } from "@/lib/invitation-ideas";

/**
 * After following one of the dashboard's recommendations (IdeasCard) into the
 * settings: the way to the next one still missing, without going back and
 * down the dashboard each time. Only while they're following them.
 */
export default function EssentialsNext() {
  const { id } = useParams<{ id: string }>();
  const { mode } = useInstance();
  const current = useSearchParams()?.get(FROM_IDEA);
  const { inv } = useSettingsContext();
  const leave = useLeaveSettings();
  if (!inv || !current) return null;

  const essentials = essentialIdeas(inv, invitationIdeas(inv, [], mode));
  const at = essentials.findIndex((idea) => idea.id === current);
  // The one after this, going round to any skipped before it.
  const next = [...essentials.slice(at + 1), ...essentials.slice(0, Math.max(at, 0))].find((idea) => !idea.on);
  const home = `/dashboard/${id}`;
  return (
    <div className="essentials-next" role="region" aria-label="Para o convite ficar ainda mais bonito">
      <Link href={home} className="essentials-next-home" aria-label="Voltar ao Início" onClick={(e) => leave(e, home)}><ArrowLeft size={15} aria-hidden="true" /> <span>Voltar ao</span> Início</Link>
      {next
        ? <Link href={essentialHref(next)} className="btn btn-ghost">Seguinte: {next.title} <ArrowRight size={15} /></Link>
        : essentials.length === 0 && <span className="essentials-next-done"><Check size={16} strokeWidth={3} aria-hidden="true" /> Está tudo</span>}
    </div>
  );
}
