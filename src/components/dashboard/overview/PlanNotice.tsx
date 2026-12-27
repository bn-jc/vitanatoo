"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag } from "lucide-react";
import { getCurrentUser } from "@/lib/users";
import { useInstance } from "@/lib/InstanceContext";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { buildSalesContactUrl, salesWhatsAppNumber } from "@/lib/instance-mode";

const linkStyle = { color: "hsl(var(--p))", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "3px" } as const;

/**
 * On the shared app, for an account with no plan yet (src/lib/plan-limits.ts):
 * it can build the invitation and the guest list, but publishing and WhatsApp
 * messages wait for a plan, which they pay for at /dashboard/plano, or, without
 * online payment, we give in /admin once they've paid. Says so, with where to
 * pay, or the prices and how to reach us. Nothing with a plan, or where
 * there are no plans.
 */
export default function PlanNotice() {
  const { sales, onlinePayments } = useInstance();
  const [noPlan, setNoPlan] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((user) => {
      // An admin helping a customer sees what the customer sees.
      if (!cancelled) setNoPlan(!!user && user.plan === null);
    });
    return () => { cancelled = true; };
  }, []);

  if (!noPlan) return null;
  const message = "Olá! Quero ativar um plano para o meu convite na Vitana.";
  const whatsapp = salesWhatsAppNumber(sales, message);
  const contact = buildSalesContactUrl(sales, message);

  return (
    <div
      role="note"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "0.75rem",
        padding: "0.95rem 1.1rem",
        marginBottom: "1.25rem",
        borderRadius: "1rem",
        border: "1px solid hsl(var(--p) / 0.3)",
        background: "hsl(var(--p) / 0.06)",
        fontSize: "0.88rem",
        lineHeight: 1.5,
      }}
    >
      <Tag size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: "0.1rem", color: "hsl(var(--p))" }} />
      <p style={{ margin: 0, minWidth: 0, textWrap: "pretty" }}>
        <strong>Ainda sem plano.</strong> Pode montar o convite e a lista de convidados à vontade. Para o publicar e enviar as mensagens por WhatsApp, precisa de um plano:{" "}
        {onlinePayments ? (
          <>
            <Link href="/dashboard/plano" style={linkStyle}>escolha e pague o seu plano</Link>
            . Fica ativo assim que o pagamento for confirmado.
          </>
        ) : (
          <>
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
          </>
        )}
      </p>
    </div>
  );
}
