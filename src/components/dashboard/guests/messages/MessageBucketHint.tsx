"use client";
import type { MessageFilter } from "@/lib/guests/messageTemplates";

/** Who is in each list and which approved WhatsApp template they get. */
export const BUCKET_HINTS: Record<MessageFilter, { text: string; template?: string }> = {
  NOT_SENT: { text: "Convidados que ainda não receberam o convite.", template: "Convite, com a imagem e os botões para responder" },
  NUDGE: { text: "Já receberam o convite mas ainda não responderam. Para lhes mandar o convite outra vez, escolha-os e use «Reenviar convite».", template: "Lembrete" },
  OPENED: { text: "Abriram o convite mas ainda não responderam: os mais prováveis de confirmar com um lembrete. Recebem o «Lembrete», ou o «Convite» se ainda não lhes enviou o convite." },
  CONFIRMED: { text: "Já confirmaram presença. Pode enviar-lhes as informações do dia, com a mesa quando já revelada.", template: "Informação do dia" },
  FAILED: { text: "O último envio não chegou (número errado ou sem WhatsApp?). Corrija o número no convidado, se for preciso, e use «Reenviar»." },
  ALL: { text: "Todos os convidados. Cada um recebe o modelo certo para a sua resposta." },
};

/** Sent by hand (no WhatsApp set up in the app): the text, with the guest's link, without image or buttons. */
const BY_HAND_HINTS: Partial<Record<MessageFilter, { text?: string; template?: string }>> = {
  NOT_SENT: { template: "Convite, com o link pessoal" },
  // There's no "Reenviar convite" by hand.
  NUDGE: { text: "Já receberam o convite mas ainda não responderam." },
  CONFIRMED: { text: "Já confirmaram presença. Pode enviar-lhes as informações do dia." },
};

export default function MessageBucketHint({ filter, byHand = false }: { filter: MessageFilter; byHand?: boolean }) {
  const hint = { ...BUCKET_HINTS[filter], ...(byHand ? BY_HAND_HINTS[filter] : undefined) };
  return (
    <p className="msg-bucket-hint">
      <span>
        {hint.text}
        {hint.template && <> {byHand ? "Recebem a mensagem" : "Recebem o modelo"} <strong>«{hint.template}»</strong>.</>}
      </span>
    </p>
  );
}
