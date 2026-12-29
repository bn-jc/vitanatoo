"use client";
import Link from "next/link";
import { planNoticeHref } from "@/components/dashboard/overview/PlanNotice";
import { AlertTriangle, MessageCircle, Send } from "lucide-react";

const WARNING_ICON = <AlertTriangle size={18} style={{ color: "hsl(38 92% 50%)", flexShrink: 0 }} />;

/** The invitation is still a draft: links don't open until it's published. */
export function DraftNotice({ onPublish }: { onPublish: () => void }) {
  return (
    <div className="glass msg-notice">
      {WARNING_ICON}
      <p style={{ margin: 0, flex: 1, minWidth: 200 }}>
        <strong>O convite ainda é um rascunho.</strong> Os links que enviar não abrem até o publicar.
      </p>
      <button type="button" className="btn btn-primary" style={{ color: "white", fontSize: "0.85rem" }} onClick={onPublish}>
        Publicar agora
      </button>
    </div>
  );
}

/** Without the app's WhatsApp, or on the free plan (`planOf`: the invitation's id), each "Enviar" opens the owner's own. */
export function OwnWhatsAppNotice({ planOf }: { planOf?: string }) {
  return (
    <div className="glass msg-notice msg-notice-info">
      <MessageCircle size={18} aria-hidden style={{ color: "hsl(var(--fg2))", flexShrink: 0 }} />
      <p style={{ margin: 0, flex: 1, minWidth: 200 }}>
        <strong>As mensagens vão do seu próprio WhatsApp.</strong>{" "}
        Toque em &quot;Enviar&quot; no convidado: a mensagem abre já escrita, com o link pessoal dele.
        {planOf && <> Com um plano, a Vitana envia por si. <Link href={planNoticeHref(planOf)} style={{ color: "hsl(var(--p))", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: "3px" }}>Ver os planos</Link></>}
      </p>
    </div>
  );
}

/** "Enviar a todos": everyone in the current list with a phone, without selecting them first. */
export function SendAllBanner({ count, what, onSend }: { count: number; /** With its article: "o convite". */ what: string; onSend: () => void }) {
  return (
    <div className="glass msg-send-all">
      <p style={{ margin: 0, flex: 1, minWidth: 200, fontSize: "0.9rem" }}>
        {count === 1 ? `1 convidado nesta lista pode receber ${what} por WhatsApp.` : `${count} convidados nesta lista podem receber ${what} por WhatsApp.`}
        <span style={{ display: "block", fontSize: "0.78rem", color: "hsl(var(--fg2))", marginTop: "0.15rem" }}>Ou escolha alguns na lista para enviar só a esses.</span>
      </p>
      <button type="button" className="btn btn-primary" style={{ color: "white", background: "hsl(var(--ok-fill))" }} onClick={onSend}>
        <Send size={16} /> Enviar a todos ({count})
      </button>
    </div>
  );
}

/** Which approved template each guest gets, and that the export carries the same text. */
export function TemplatesInfo() {
  return (
    <p style={{ margin: 0, padding: "0.85rem 1.1rem", borderRadius: "1rem", border: "1px solid hsl(210 80% 55% / 0.35)", background: "hsl(210 80% 55% / 0.08)", fontSize: "0.82rem", lineHeight: 1.45 }}>
      ℹ️ O WhatsApp envia os modelos aprovados pela Meta, escolhidos pela situação de cada convidado: o convite (com a imagem e os botões para responder) a quem ainda não o recebeu, o lembrete a quem não respondeu e a informação do dia a quem confirmou. A exportação dá o mesmo texto, para enviar à mão do seu telemóvel.
    </p>
  );
}

/** The Messages tab's own CSS: its notices, and the table on wide screens vs the cards on phones. */
export function MessagesStyles() {
  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `
          .msg-mobile-list-only { display: none; }
          .msg-select-all { display: flex; align-items: center; gap: 0.75rem; min-height: 44px; padding: 0.6rem 1.1rem; border-radius: 1rem; border: 1px solid hsl(var(--border)); font-size: 0.88rem; font-weight: 700; cursor: pointer; }
          .msg-bucket-hint { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.35rem 0.75rem; margin: -0.5rem 0 0; font-size: 0.86rem; line-height: 1.5; color: hsl(var(--fg2)); }
          .msg-bucket-hint strong { color: hsl(var(--fg)); }
          .msg-bucket-hint .guest-bulk-link { display: inline-flex; align-items: center; gap: 0.3rem; text-decoration: none; }
          .msg-notice, .msg-send-all { display: flex; align-items: center; gap: 0.85rem; flex-wrap: wrap; padding: 1rem 1.25rem; border-radius: 1.25rem; font-size: 0.85rem; line-height: 1.5; }
          .registry-card { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 1.25rem; padding: 1.1rem 1.25rem; border-radius: 1.25rem; border: 1px solid hsl(var(--border)); }
          .msg-notice { border: 1px solid hsl(38 92% 50% / 0.3); background: hsl(38 92% 50% / 0.06); }
          .msg-notice-info { border-color: hsl(var(--border)); background: hsl(var(--card)); }
          .msg-send-all { border: 1px solid hsl(var(--ok) / 0.25); background: hsl(var(--ok) / 0.05); }
          @media (max-width: 640px) { .msg-notice .btn, .msg-send-all .btn, .registry-card .registry-card-send, .thank-you-send { width: 100%; justify-content: center; } }
          @media (max-width: 768px) {
            .msg-desktop-table-only { display: none !important; }
            .msg-mobile-list-only { display: flex !important; flex-direction: column; gap: 1rem; }
          }
        `,
      }}
    />
  );
}
