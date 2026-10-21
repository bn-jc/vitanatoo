"use client";
import { Pencil } from "lucide-react";
import type { MessageFilter, TemplateField } from "@/lib/guests/messageTemplates";

/** Who is in each list and which message they get. */
export const BUCKET_HINTS: Record<MessageFilter, { text: string; template?: { field: TemplateField; name: string } }> = {
  NOT_SENT: { text: "Convidados que ainda não receberam o convite.", template: { field: "waTemplate", name: "Convite Inicial" } },
  NUDGE: { text: "Já receberam o convite mas ainda não responderam.", template: { field: "nudgeTemplate", name: "Lembrete" } },
  OPENED: { text: "Abriram o convite mas ainda não responderam: os mais prováveis de confirmar com um lembrete. Recebem o «Lembrete», ou o «Convite Inicial» se ainda não lhes enviou o convite pela app." },
  CONFIRMED: { text: "Já confirmaram presença. Pode enviar-lhes informações do dia (local, horário…).", template: { field: "infoTemplate", name: "Confirmados" } },
  FAILED: { text: "O último envio não chegou (número errado ou sem WhatsApp?). Use «Reenviar» para confirmar ou corrigir o número e tentar de novo." },
  ALL: { text: "Todos os convidados. Cada um recebe a mensagem certa para a sua resposta." },
};

interface MessageBucketHintProps {
  filter: MessageFilter;
  onEditTemplate: (field: TemplateField) => void;
}

export default function MessageBucketHint({ filter, onEditTemplate }: MessageBucketHintProps) {
  const hint = BUCKET_HINTS[filter];
  return (
    <p className="msg-bucket-hint">
      <span>
        {hint.text}
        {hint.template && <> Recebem a mensagem <strong>«{hint.template.name}»</strong>.</>}
      </span>
      {hint.template && (
        <button type="button" className="guest-bulk-link" onClick={() => onEditTemplate(hint.template!.field)}>
          <Pencil size={12} /> Ver / editar mensagem
        </button>
      )}
    </p>
  );
}
