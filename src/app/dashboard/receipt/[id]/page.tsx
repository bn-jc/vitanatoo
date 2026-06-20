import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Printer, Heart, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PrintButton } from "@/components/ui/PrintButton";

export default async function ReceiptPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await getSession();
  if (!session) redirect("/login");

  const invitationId = params.id;

  // Find the confirmed payment for this invitation
  const payment = await prisma.payment.findFirst({
    where: {
      invitationId,
      status: "CONFIRMED"
    },
    include: {
      user: true,
      invitation: true
    }
  });

  if (!payment) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", gap: "1rem", padding: "2rem" }}>
        <h1 style={{ fontFamily: "var(--serif)", fontSize: "2rem" }}>Recibo não encontrado</h1>
        <p style={{ color: "hsl(var(--fg2))" }}>Não foi encontrado um pagamento confirmado para este convite.</p>
        <Link href="/dashboard" className="btn btn-ghost" style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <ArrowLeft size={16} /> Voltar ao Dashboard
        </Link>
      </div>
    );
  }

  // Check authorization: User must be ADMIN, ACCOUNTING, or the owner of the invitation
  if (session.user.role !== "ADMIN" && session.user.role !== "ACCOUNTING" && payment.invitation.userId !== session.user.id) {
    redirect("/dashboard");
  }

  // Fetch platform configuration for support contacts
  const configs = await prisma.platformConfig.findMany({
    where: { key: { in: ["support_email", "support_msisdn"] } }
  });
  const configMap = configs.reduce((acc: any, c: any) => ({ ...acc, [c.key]: c.value }), {} as Record<string, string>);
  const supportEmail = configMap.support_email || "suporte@vitana.co.mz";
  const supportMsisdn = configMap.support_msisdn || "";

  return (
    <div className="receipt-outer" style={{ minHeight: "100vh", background: "white", color: "black", padding: "2rem", display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
      {/* Responsive & Print Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          html, body, .receipt-outer {
            background: white !important;
            color: black !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            display: block !important;
          }
          .no-print { display: none !important; }
          .receipt-container {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: none !important;
          }
        }
        @media screen and (max-width: 640px) {
          .receipt-outer {
            padding: 1rem !important;
          }
          .receipt-container {
            padding: 1.5rem !important;
            border-radius: 1rem !important;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05) !important;
          }
          .receipt-header {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 1.5rem !important;
            margin-bottom: 2.5rem !important;
          }
          .receipt-header-right {
            text-align: left !important;
          }
          .receipt-billing {
            flex-direction: column !important;
            gap: 1.5rem !important;
            margin-bottom: 2rem !important;
          }
          .receipt-totals {
            width: 100% !important;
          }
          .receipt-footer {
            margin-top: 3rem !important;
          }
        }
      `}} />

      <div className="receipt-container anim-up" style={{ width: "100%", maxWidth: "800px", background: "white", padding: "4rem", borderRadius: "1.5rem", border: "1px solid #e5e7eb", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}>
        {/* Header Actions (No Print) */}
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "3rem", borderBottom: "1px solid #e5e7eb", paddingBottom: "1rem" }}>
          <Link href={session.user.role === "ADMIN" ? "/dashboard/admin" : "/dashboard"} className="btn btn-ghost" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#4b5563" }}>
            <ArrowLeft size={16} /> Voltar
          </Link>
          <PrintButton />
        </div>

        {/* Receipt Content */}
        <div className="receipt-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "4rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
              <Heart fill="black" size={32} />
              <span style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, letterSpacing: "-0.05em" }}>Vitana</span>
            </div>
            <p style={{ color: "#4b5563", fontSize: "0.875rem", lineHeight: "1.5" }}>
              Vitana Digital RSVPs<br />
              Maputo, Moçambique<br />
              {supportEmail}<br />
              {supportMsisdn}
            </p>
          </div>
          <div className="receipt-header-right" style={{ textAlign: "right" }}>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "2.5rem", fontWeight: 700, color: "black", marginBottom: "0.5rem", textTransform: "uppercase" }}>Recibo</h1>
            <p style={{ color: "#4b5563", fontSize: "0.875rem" }}>
              <span style={{ fontWeight: 600 }}>Data:</span> {new Date(payment.createdAt).toLocaleDateString("pt-PT")}<br />
              <span style={{ fontWeight: 600 }}>Ref:</span> {payment.transactionRef}<br />
              <span style={{ fontWeight: 600 }}>Fatura #</span> V-{payment.id.substring(payment.id.length - 6).toUpperCase()}
            </p>
          </div>
        </div>

        <div className="receipt-billing" style={{ display: "flex", justifyContent: "space-between", marginBottom: "3rem", gap: "2rem" }}>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>Faturado a</h3>
            <p style={{ fontSize: "1rem", color: "black", lineHeight: "1.5" }}>
              <strong>{payment.user.name || "Cliente Vitana"}</strong><br />
              Telefone: {payment.payerPhone}<br />
              Conta: {payment.user.phone}
            </p>
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>Detalhes do Evento</h3>
            <p style={{ fontSize: "1rem", color: "black", lineHeight: "1.5" }}>
              <strong>{payment.invitation.brideName} & {payment.invitation.groomName}</strong><br />
              {payment.invitation.title}<br />
              {payment.invitation.eventDate ? new Date(payment.invitation.eventDate).toLocaleDateString("pt-PT") : "Data a definir"}
            </p>
          </div>
        </div>

        {/* Payment Line Items */}
        <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch", marginBottom: "3rem" }}>
          <table style={{ width: "100%", minWidth: "500px", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid black" }}>
                <th style={{ textAlign: "left", padding: "1rem 0", color: "black", fontWeight: 700 }}>Descrição do Serviço</th>
                <th style={{ textAlign: "center", padding: "1rem 0", color: "black", fontWeight: 700 }}>Método</th>
                <th style={{ textAlign: "right", padding: "1rem 0", color: "black", fontWeight: 700 }}>Valor (MZN)</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                <td style={{ padding: "1.5rem 0", color: "black" }}>
                  <strong>Assinatura Vitana RSVP ({payment.tier === "tier1" ? "Básico" : payment.tier === "tier2" ? "Standard" : "Premium"})</strong>
                  <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.875rem", color: "#6b7280" }}>Ativação de convite digital com suporte a confirmações de presença.</p>
                </td>
                <td style={{ textAlign: "center", padding: "1.5rem 0", color: "black", textTransform: "uppercase" }}>{payment.method}</td>
                <td style={{ textAlign: "right", padding: "1.5rem 0", color: "black", fontWeight: 600 }}>{(payment.amount / 100).toFixed(2)} MT</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <div className="receipt-totals" style={{ width: "300px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px solid #e5e7eb", color: "#4b5563" }}>
              <span>Subtotal</span>
              <span>{(payment.amount / 100).toFixed(2)} MT</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "1rem 0", fontWeight: 800, fontSize: "1.25rem", color: "black", borderBottom: "2px solid black" }}>
              <span>Total Pago</span>
              <span>{(payment.amount / 100).toFixed(2)} MT</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="receipt-footer" style={{ marginTop: "6rem", textAlign: "center", color: "#6b7280", fontSize: "0.875rem" }}>
          <p style={{ fontWeight: 600, color: "black", marginBottom: "0.25rem" }}>Obrigado por escolher a Vitana!</p>
          <p>Se tiver alguma dúvida sobre este recibo, por favor contacte o nosso suporte.</p>
        </div>
      </div>
    </div>
  );
}
