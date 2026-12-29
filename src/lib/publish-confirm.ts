import type { Invitation } from "@/lib/invitations";
import type { InstanceMode } from "@/lib/instance-mode";
import { formatDate } from "@/lib/date-utils";
import { recommendedEssentials } from "@/lib/idea-timing";
import { namesLocked } from "@/lib/event-locks";
import { retentionDeletesOn, retentionLength } from "@/lib/retention";

/**
 * What the "publicar" question says before the owner agrees: guests can open
 * it, and on the shared app that the names are fixed from then on and when it
 * will be deleted, and what would still make it theirs (IdeasCard).
 */
export function publishDescription(inv: Invitation, mode: InstanceMode): { description: string; reminder?: string; note?: string } {
  const description = "Os convidados passam a conseguir abrir o convite pelo link de cada um. Pode voltar a rascunho a qualquer momento.";
  const missing = recommendedEssentials(inv, mode).filter((idea) => !idea.on).map((idea) => idea.title.charAt(0).toLowerCase() + idea.title.slice(1));
  const reminder = missing.length ? { reminder: `Ainda pode juntar: ${new Intl.ListFormat("pt-PT").format(missing)}. Agora ou depois de publicar.` } : {};
  if (mode !== "platform") return { description, ...reminder };
  const deletesOn = retentionDeletesOn(inv, null);
  const note = [
    !inv.oldTerms && !namesLocked(mode, inv) && "Confira os nomes: depois de publicar já não os pode mudar.",
    deletesOn && `O convite fica disponível até ${formatDate(deletesOn.toISOString())}, ${retentionLength(inv)} depois do evento, e é então apagado.`,
  ].filter(Boolean).join(" ");
  return { description, ...reminder, ...(note ? { note } : {}) };
}
