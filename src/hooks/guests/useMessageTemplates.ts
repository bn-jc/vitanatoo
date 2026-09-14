import { useEffect, useState } from "react";

const DEFAULT_WA_TEMPLATE =
  "Olá *{{nome}}*! Temos o prazer de vos convidar para o nosso casamento. Por favor confirmem a vossa presença através do link personalizado: {{link}}";
const DEFAULT_NUDGE_TEMPLATE =
  "Olá *{{nome}}*! Só para lembrar que o prazo para confirmar a presença no nosso casamento está a terminar. Confirma o RSVP no link: {{link}}";
const DEFAULT_INFO_TEMPLATE =
  "Olá *{{nome}}*! Obrigado por confirmares a tua presença no nosso casamento. Acede ao link para ver o mapa de mesas e outras novidades: {{link}}";

/**
 * The 3 WhatsApp/SMS message templates (initial invite, nudge, confirmed-info),
 * persisted per-invitation in localStorage. Shared by the broadcast queue
 * (via GuestProvider) and the single-guest composer, which previously each
 * read/wrote these keys independently.
 */
export function useMessageTemplates(invitationId: string | undefined) {
  const [waTemplate, setWaTemplateState] = useState(DEFAULT_WA_TEMPLATE);
  const [nudgeTemplate, setNudgeTemplateState] = useState(DEFAULT_NUDGE_TEMPLATE);
  const [infoTemplate, setInfoTemplateState] = useState(DEFAULT_INFO_TEMPLATE);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const saved =
      localStorage.getItem(`vitanatoo_wa_template_${invitationId}`) ||
      localStorage.getItem("vitanatoo_wa_template");
    if (saved) setWaTemplateState(saved);

    const savedNudge =
      localStorage.getItem(`vitanatoo_wa_nudge_template_${invitationId}`) ||
      localStorage.getItem("vitanatoo_wa_nudge_template");
    if (savedNudge) setNudgeTemplateState(savedNudge);

    const savedInfo =
      localStorage.getItem(`vitanatoo_wa_info_template_${invitationId}`) ||
      localStorage.getItem("vitanatoo_wa_info_template");
    if (savedInfo) setInfoTemplateState(savedInfo);
  }, [invitationId]);

  const setWaTemplate = (text: string) => {
    setWaTemplateState(text);
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_wa_template_${invitationId}`, text);
    }
  };

  const setNudgeTemplate = (text: string) => {
    setNudgeTemplateState(text);
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_wa_nudge_template_${invitationId}`, text);
    }
  };

  const setInfoTemplate = (text: string) => {
    setInfoTemplateState(text);
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_wa_info_template_${invitationId}`, text);
    }
  };

  return {
    waTemplate,
    setWaTemplate,
    nudgeTemplate,
    setNudgeTemplate,
    infoTemplate,
    setInfoTemplate,
  };
}
