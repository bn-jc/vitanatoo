import type { Invitation } from "@/lib/invitations";
import type { InstanceMode } from "@/lib/instance-mode";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";
import { invitationNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import { scheduleCheck } from "@/lib/event-place";
import { formatDate } from "@/lib/date-utils";
import { recommendedEssentials } from "@/lib/idea-timing";
import { linkLocked, namesLocked } from "@/lib/event-locks";
import { retentionDeletesOn, retentionLength } from "@/lib/retention";

/**
 * What the "publicar" question says before the owner agrees: guests can open
 * it, and on the shared app that the names and link are fixed from then on and when it
 * will be deleted, the hours and place guests will be told (`schedule`), and what would still make it theirs (IdeasCard).
 */
export function publishDescription(inv: Invitation, mode: InstanceMode): Pick<ConfirmModalState, "description" | "schedule" | "lasting" | "reminder" | "note"> {
  const opens = "Os convidados passam a poder abrir o convite pelo link de cada um.";
  const missing = recommendedEssentials(inv, mode).filter((idea) => !idea.on).map((idea) => idea.title.charAt(0).toLowerCase() + idea.title.slice(1));
  const reminder = missing.length ? { reminder: `Ainda pode juntar: ${new Intl.ListFormat("pt-PT").format(missing)}. Agora ou depois de publicar.` } : {};
  const schedule = scheduleCheck(inv);
  const back = { schedule, description: `${opens} Pode voltar a rascunho a qualquer momento.` };
  if (mode !== "platform") return { ...back, ...reminder };
  // The names first and large: they're the one thing going back to a draft doesn't undo.
  const fixesNames = !inv.oldTerms && !namesLocked(mode, inv);
  const fixesLink = linkLocked(mode, inv) ? "" : " O endereço do convite deixa de se poder mudar.";
  const deletesOn = retentionDeletesOn(inv, null);
  return {
    ...(fixesNames
      ? { schedule, description: `${opens}${fixesLink}`, lasting: { value: invitationNames(inv), text: `${isBirthday(inv) ? "O nome está certo? Depois de publicar já não o" : "Os nomes estão certos? Depois de publicar já não os"} pode mudar.` } }
      : { schedule, description: `${back.description}${fixesLink}` }),
    ...reminder,
    ...(deletesOn ? { note: `O convite fica disponível até ${formatDate(deletesOn.toISOString())}, ${retentionLength(inv)} depois do evento, e é então apagado.` } : {}),
  };
}
