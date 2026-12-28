"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag } from "lucide-react";
import { formatPhone } from "@/lib/admin-customers";
import { getCurrentUser, type User } from "@/lib/users";
import PaymentDetails from "./PaymentDetails";
import { useInstance } from "@/lib/InstanceContext";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { buildSalesContactUrl, salesWhatsAppNumber } from "@/lib/instance-mode";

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
const iconStyle = { flexShrink: 0, marginTop: "0.1rem", color: "hsl(var(--p))" } as const;

/**
 * On the shared app, for an invitation with no plan yet (src/lib/plan-limits.ts),
 * or on the list of invitations when none has one: they can build it and the
 * guest list, but publishing and WhatsApp messages wait for a plan, which we give
 * that event in /admin once they've paid. Says
 * so, with the prices, our M-Pesa and e-Mola numbers where they're set
 * (src/lib/payment-accounts.ts) and how to reach us. Nothing with a plan, or where
 * there are no plans.
 */
export default function PlanNotice({ hasPlan, eventTitle }: {
  /** Whether the invitation shown (or any on the list) has a plan. */
  hasPlan: boolean;
  /** The invitation's title, on its own page: the receipt says what was paid for. */
  eventTitle?: string;
}) {
  const { sales } = useInstance();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((current) => {
      // An admin helping a customer sees what the customer sees.
      // `plan` is only there where there are plans.
      if (!cancelled && current?.plan !== undefined) setUser(current);
    });
    return () => { cancelled = true; };
  }, []);

  if (!user || hasPlan) return null;
  const lead = eventTitle === undefined ? "Ainda sem plano." : "Este convite ainda não tem plano.";
  if (user.payTo) {
    // Says whose account it is, so we know who to give the plan to in /admin.
    const receipt = buildSalesContactUrl(sales, `Olá! Paguei um plano na Vitana e envio o comprovativo.\nConta: ${[user.name, formatPhone(user.phone)].filter(Boolean).join(", ")}\n${eventTitle ? `Convite: ${eventTitle}\n` : ""}Plano: `);
    return (
      <div role="note" className="plan-pay" style={boxStyle}>
        {/* On a phone it sits above the couple's own invitations, so it's kept short there. */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media (max-width: 640px) {
            .plan-pay { padding: 0.8rem 1rem !important; }
            .plan-pay .plan-pay-wide { display: none; }
            .plan-pay .plan-pay-accounts { margin: 0.25rem 0 !important; }
            .plan-pay .plan-pay-accounts, .plan-pay .plan-pay-accounts dl { gap: 0 !important; }
            /* Plain, so the two don't touch and each number stays beside its name at 320px. */
            .plan-pay .plan-pay-accounts .btn { background: none; border-color: transparent; box-shadow: none; padding: 0 !important; color: hsl(var(--p)); }
            .plan-pay .plan-pay-accounts dt { min-width: 3.3rem !important; }
          }
        ` }} />
        <Tag className="plan-pay-wide" size={18} aria-hidden="true" style={iconStyle} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: 0, textWrap: "pretty" }}>
            <strong>{lead}</strong> <span className="plan-pay-wide">Pode montar o convite e a lista de convidados à vontade. </span>Para publicar o convite e enviar as mensagens por WhatsApp, <Link href="/#precos" style={linkStyle}>escolha um plano</Link> e envie o valor para:
          </p>
          <PaymentDetails accounts={user.payTo} />
          <p style={{ margin: 0, textWrap: "pretty" }}>Envie-nos o comprovativo e ativamos o plano.</p>
          {receipt && (
            <SalesContactLink href={receipt} placement="plan" className="btn btn-primary btn-sm" style={{ width: "auto", minHeight: 44, marginTop: "0.6rem" }}>
              {sales.whatsapp ? "Enviar comprovativo por WhatsApp" : "Enviar comprovativo por email"}
            </SalesContactLink>
          )}
        </div>
      </div>
    );
  }
  const message = "Olá! Quero ativar um plano para o meu convite na Vitana.";
  const whatsapp = salesWhatsAppNumber(sales, message);
  const contact = buildSalesContactUrl(sales, message);

  return (
    <div
      role="note"
      style={boxStyle}
    >
      <Tag size={18} aria-hidden="true" style={iconStyle} />
      <p style={{ margin: 0, minWidth: 0, textWrap: "pretty" }}>
        <strong>{lead}</strong> Pode montar o convite e a lista de convidados à vontade. Para o publicar e enviar as mensagens por WhatsApp, precisa de um plano:{" "}
        <Link href="/#precos" style={linkStyle}>veja os preços</Link>
        {whatsapp ? (
          <>
            {" "}e fale connosco pelo WhatsApp, <SalesContactLink href={whatsapp.href} placement="plan" style={{ whiteSpace: "nowrap", ...linkStyle }}>{whatsapp.label}</SalesContactLink>
          </>
        ) : contact && (
          <>
            {" "}e{" "}
            <a href={contact} target="_blank" rel="noreferrer" style={linkStyle}>fale connosco</a>
          </>
        )}
        . Ativamos o plano assim que recebermos o pagamento.
      </p>
    </div>
  );
}
