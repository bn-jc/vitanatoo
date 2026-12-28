"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Tag } from "lucide-react";
import { formatPhone } from "@/lib/admin-customers";
import { getCurrentUser, type User } from "@/lib/users";
import PaymentDetails from "./PaymentDetails";
import { useInstance } from "@/lib/InstanceContext";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { buildSalesContactUrl, salesWhatsAppNumber } from "@/lib/instance-mode";
import { FREE_GUEST_LIMIT, hasPaidTools, isFreeEvent } from "@/lib/plans";
import { retentionLength } from "@/lib/retention";
import { readChosenPlan } from "@/lib/chosen-plan";
import type { Invitation } from "@/lib/invitations";

const linkStyle = { color: "hsl(var(--p))", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "3px" } as const;

const boxStyle = {
  display: "flex",
  alignItems: "flex-start",
  gap: "0.75rem",
  padding: "0.95rem 1.1rem",
  margin: "0.75rem 0 1.25rem",
  borderRadius: "1rem",
  border: "1px solid hsl(var(--p) / 0.3)",
  background: "hsl(var(--p) / 0.06)",
  fontSize: "0.88rem",
  lineHeight: 1.5,
} as const;

/** Where the dashboard's "faz parte dos planos pagos" notes lead: this notice, opened. */
export const planNoticeHref = (invitationId: string) => `/dashboard/${invitationId}#plano`;

/**
 * On the shared app, for an invitation on the free plan (src/lib/plan-limits.ts):
 * what it has and, opened, what a paid plan adds and how to get one: the prices,
 * our M-Pesa and e-Mola numbers where they're set (src/lib/payment-accounts.ts)
 * and how to reach us. We give that event the plan in /admin once it's paid.
 * Nothing with a paid plan, or where there are no plans.
 */
export default function PlanNotice({ inv }: { inv: Invitation }) {
  const { sales, mode } = useInstance();
  const free = isFreeEvent(mode, inv);
  const [user, setUser] = useState<User | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (!free) return;
    let cancelled = false;
    // After mounting: the server has no choice to draw.
    setChosen(readChosenPlan()); // eslint-disable-line react-hooks/set-state-in-effect
    // An admin helping a customer sees what the customer sees.
    getCurrentUser().then((current) => { if (!cancelled && current) setUser(current); });
    // Arriving from a feature the free plan doesn't have.
    const openIfAsked = () => {
      if (window.location.hash !== "#plano" || !detailsRef.current) return;
      detailsRef.current.open = true;
      detailsRef.current.scrollIntoView({ block: "center" });
    };
    openIfAsked();
    window.addEventListener("hashchange", openIfAsked);
    return () => { cancelled = true; window.removeEventListener("hashchange", openIfAsked); };
  }, [free]);

  if (!free) return null;
  const extraDate = !!inv.extraDateOfId;
  // Says whose account it is, so we know who to give the plan to in /admin.
  const receipt = buildSalesContactUrl(sales, `Olá! Paguei um plano na Vitana e envio o comprovativo.\nConta: ${[user?.name, user && formatPhone(user.phone)].filter(Boolean).join(", ")}\nConvite: ${inv.title}\nPlano: ${extraDate ? "outro dia do mesmo evento" : chosen ?? ""}`);
  const message = extraDate ? "Olá! Quero ativar outro dia do meu evento na Vitana." : `Olá! Quero ativar ${chosen ? `o plano ${chosen}` : "um plano"} para o meu convite na Vitana.`;
  const whatsapp = salesWhatsAppNumber(sales, message);
  const contact = buildSalesContactUrl(sales, message);

  return (
    <div id="plano" role="note" style={boxStyle}>
      <Tag size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: "0.1rem", color: "hsl(var(--p))" }} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <p style={{ margin: 0, textWrap: "pretty" }}>
          <strong>{extraDate ? "Outro dia, no plano Grátis." : "Plano Grátis."}</strong> Até {FREE_GUEST_LIMIT} pessoas. Envia os convites do seu próprio WhatsApp e acompanha aqui as respostas. O convite fica disponível até {retentionLength(inv)} depois do evento.
        </p>
        <details ref={detailsRef} style={{ marginTop: "0.25rem" }}>
          <summary style={{ cursor: "pointer", color: "hsl(var(--p))", fontWeight: 700, minHeight: 44, display: "list-item", lineHeight: "44px" }}>
            {extraDate ? "Ativar este dia" : chosen ? `Ativar o plano ${chosen}` : "Quero que a Vitana envie por mim"}
          </summary>
          <p style={{ margin: 0, textWrap: "pretty" }}>
            Com um plano, a Vitana envia os convites, os lembretes, a confirmação a quem responde e os agradecimentos{hasPaidTools(mode, inv) ? "" : ", e tem também as mesas e o PDF de recordação"}.{" "}
            {extraDate && "Um dia a mais custa metade do que pagou pelo evento. "}
            <Link href="/#precos" style={linkStyle}>{chosen && !extraDate ? "Veja os preços" : "Veja os planos"}</Link>
            {user?.payTo ? " e envie o valor para:" : whatsapp ? (
              <> e fale connosco pelo WhatsApp, <SalesContactLink href={whatsapp.href} placement="plan" style={{ whiteSpace: "nowrap", ...linkStyle }}>{whatsapp.label}</SalesContactLink>.</>
            ) : contact ? (
              <> e <a href={contact} target="_blank" rel="noreferrer" style={linkStyle}>fale connosco</a>.</>
            ) : "."}
          </p>
          {user?.payTo && <>
            <PaymentDetails accounts={user.payTo} />
            <p style={{ margin: 0, textWrap: "pretty" }}>Envie-nos o comprovativo e ativamos o plano.</p>
            {receipt && (
              <SalesContactLink href={receipt} placement="plan" className="btn btn-primary btn-sm" style={{ width: "auto", minHeight: 44, marginTop: "0.6rem" }}>
                {sales.whatsapp ? "Enviar comprovativo por WhatsApp" : "Enviar comprovativo por email"}
              </SalesContactLink>
            )}
          </>}
        </details>
      </div>
    </div>
  );
}
