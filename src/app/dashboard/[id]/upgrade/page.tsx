"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, CheckCircle, Clock, XCircle,
  Smartphone, Users, Zap, Shield, Loader2, ChevronRight
} from "lucide-react";
import { getInvitation } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";

interface PlatformConfig {
  mpesa_number: string;
  emola_number: string;
  mkesh_number: string;
  mpesa_name: string;
  price_tier1: string;
  price_tier2: string;
  price_tier3: string;
  tier1_max_guests: string;
  tier2_max_guests: string;
  grace_period_hours: string;
}

interface Payment {
  id: string;
  status: "PENDING" | "CONFIRMED" | "REJECTED";
  tier: string;
  amount: number;
  method: string;
  transactionRef: string;
  adminNote?: string;
}

const METHOD_LABELS: Record<string, string> = {
  mpesa: "M-Pesa",
  emola: "e-Mola",
  mkesh: "mKesh",
};

export default function UpgradePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [inv, setInv] = useState<any>(null);
  const [config, setConfig] = useState<PlatformConfig | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState<"tier1" | "tier2" | "tier3">("tier1");
  const [selectedMethod, setSelectedMethod] = useState<"mpesa" | "emola" | "mkesh">("mpesa");
  const [payerPhone, setPayerPhone] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) { router.push("/login"); return; }

      const [invitation, configRes, paymentRes] = await Promise.all([
        getInvitation(id),
        fetch("/api/admin/config"),
        fetch(`/api/payments?invitationId=${id}`)
      ]);

      if (!invitation) { router.push("/dashboard"); return; }
      if (invitation.isPaid) { router.push(`/dashboard/${id}`); return; }

      setInv(invitation);
      if (configRes.ok) setConfig(await configRes.json());
      if (paymentRes.ok) {
        const p = await paymentRes.json();
        if (p) setPayment(p);
      }
      setLoading(false);
    }
    load();
  }, [id, router]);

  const fmt = (centavos: string) => `${(parseInt(centavos) / 100).toFixed(0)} MZN`;

  const tiers = config ? [
    {
      id: "tier1",
      label: "Básico",
      maxGuests: parseInt(config.tier1_max_guests),
      price: fmt(config.price_tier1),
      rawPrice: parseInt(config.price_tier1),
      features: [`Até ${config.tier1_max_guests} convidados`, "Todas as funcionalidades", "Link único do convite", "Suporte básico"],
    },
    {
      id: "tier2",
      label: "Standard",
      maxGuests: parseInt(config.tier2_max_guests),
      price: fmt(config.price_tier2),
      rawPrice: parseInt(config.price_tier2),
      features: [`Até ${config.tier2_max_guests} convidados`, "Todas as funcionalidades", "Link único do convite", "Suporte prioritário"],
      popular: true,
    },
    {
      id: "tier3",
      label: "Premium",
      maxGuests: Infinity,
      price: fmt(config.price_tier3),
      rawPrice: parseInt(config.price_tier3),
      features: ["Convidados ilimitados", "Todas as funcionalidades", "Link único do convite", "Suporte VIP"],
    },
  ] : [];

  const methodNumber = config ? {
    mpesa: config.mpesa_number,
    emola: config.emola_number,
    mkesh: config.mkesh_number,
  }[selectedMethod] : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!payerPhone.trim() || !transactionRef.trim()) {
      setSubmitError("Preencha todos os campos.");
      return;
    }
    if (transactionRef.trim().length < 6) {
      setSubmitError("A referência deve ter pelo menos 6 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId: id, tier: selectedTier, method: selectedMethod, payerPhone, transactionRef })
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Erro ao submeter pagamento.");
      } else {
        setPayment(data);
        setSubmitSuccess(true);
      }
    } catch {
      setSubmitError("Erro de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 className="spin" size={36} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", paddingBottom: "4rem" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <Link href="/dashboard" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ArrowLeft size={16} /> Voltar
          </Link>
        </div>
      </header>

      <main style={{ maxWidth: 860, margin: "0 auto", padding: "2rem 1.5rem" }}>

        {/* Title */}
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", borderRadius: "999px", padding: "0.35rem 1rem", fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>
            <Zap size={13} /> Activar Convite
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(1.8rem, 4vw, 2.8rem)", fontWeight: 700, marginBottom: "0.75rem" }}>
            {inv?.brideName} & {inv?.groomName}
          </h1>
          <p style={{ color: "hsl(var(--fg2))", maxWidth: 480, margin: "0 auto", lineHeight: 1.7 }}>
            Escolha o plano certo para o vosso dia especial e ative o convite com um simples pagamento via M-Pesa.
          </p>
        </div>

        {/* Payment already CONFIRMED */}
        {payment?.status === "CONFIRMED" && (
          <div style={{ background: "hsl(145 60% 50%/0.1)", border: "1px solid hsl(145 60% 50%/0.3)", borderRadius: "1.5rem", padding: "2rem", textAlign: "center", marginBottom: "2rem" }}>
            <CheckCircle size={48} color="hsl(145 60% 50%)" style={{ marginBottom: "1rem" }} />
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Pagamento Confirmado!</h2>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>O vosso convite está activo e publicado.</p>
            <Link href={`/dashboard/${id}`} className="btn btn-primary" style={{ color: "white" }}>
              Ver Convite <ChevronRight size={16} />
            </Link>
          </div>
        )}

        {/* Payment PENDING */}
        {payment?.status === "PENDING" && (
          <div style={{ background: "hsl(45 90% 55%/0.1)", border: "1px solid hsl(45 90% 55%/0.3)", borderRadius: "1.5rem", padding: "2rem", textAlign: "center", marginBottom: "2rem" }}>
            <Clock size={48} color="hsl(45 90% 55%)" style={{ marginBottom: "1rem" }} />
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Pagamento em Análise</h2>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.5rem" }}>
              Referência submetida: <strong>{payment.transactionRef}</strong> via <strong>{METHOD_LABELS[payment.method]}</strong>
            </p>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem" }}>
              O nosso equipa irá confirmar o pagamento em breve. Pode fechar esta página.
            </p>
          </div>
        )}

        {/* Payment REJECTED */}
        {payment?.status === "REJECTED" && (
          <div style={{ background: "hsl(0 80% 60%/0.1)", border: "1px solid hsl(0 80% 60%/0.3)", borderRadius: "1.5rem", padding: "2rem", textAlign: "center", marginBottom: "2rem" }}>
            <XCircle size={48} color="hsl(0 80% 60%)" style={{ marginBottom: "1rem" }} />
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Pagamento Rejeitado</h2>
            {payment.adminNote && <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.5rem" }}>Motivo: {payment.adminNote}</p>}
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem" }}>Por favor submeta novamente com os dados corretos.</p>
          </div>
        )}

        {/* Tiers */}
        {(!payment || payment.status === "REJECTED") && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
              {tiers.map(tier => (
                <div
                  key={tier.id}
                  onClick={() => setSelectedTier(tier.id as any)}
                  style={{
                    background: "hsl(var(--card))",
                    border: `2px solid ${selectedTier === tier.id ? "hsl(var(--p))" : "hsl(var(--border))"}`,
                    borderRadius: "1.5rem",
                    padding: "1.5rem",
                    cursor: "pointer",
                    transition: "border-color 0.2s, box-shadow 0.2s",
                    boxShadow: selectedTier === tier.id ? "0 0 0 4px hsl(var(--p)/0.12)" : "none",
                    position: "relative",
                  }}
                >
                  {tier.popular && (
                    <div style={{ position: "absolute", top: "-0.75rem", left: "50%", transform: "translateX(-50%)", background: "hsl(var(--p))", color: "white", borderRadius: "999px", padding: "0.2rem 0.9rem", fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", whiteSpace: "nowrap" }}>
                      Mais popular
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: 700, fontSize: "1rem" }}>{tier.label}</span>
                    <div style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${selectedTier === tier.id ? "hsl(var(--p))" : "hsl(var(--border))"}`, background: selectedTier === tier.id ? "hsl(var(--p))" : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {selectedTier === tier.id && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "white" }} />}
                    </div>
                  </div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "hsl(var(--p))", marginBottom: "0.25rem" }}>{tier.price}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "hsl(var(--fg2))", fontSize: "0.8rem", marginBottom: "1rem" }}>
                    <Users size={12} />
                    {tier.maxGuests === Infinity ? "Ilimitado" : `Até ${tier.maxGuests} convidados`}
                  </div>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {tier.features.map((f, i) => (
                      <li key={i} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
                        <CheckCircle size={13} color="hsl(145 60% 50%)" style={{ flexShrink: 0 }} /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Payment Instructions */}
            <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2rem", marginBottom: "2rem" }}>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700, marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Smartphone size={20} color="hsl(var(--p))" /> Como Pagar
              </h2>

              {/* Method selector */}
              <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
                {(["mpesa", "emola", "mkesh"] as const).filter(m => config?.[`${m}_number` as keyof PlatformConfig]).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMethod(m)}
                    style={{
                      padding: "0.5rem 1.25rem",
                      borderRadius: "999px",
                      border: `2px solid ${selectedMethod === m ? "hsl(var(--p))" : "hsl(var(--border))"}`,
                      background: selectedMethod === m ? "hsl(var(--p)/0.1)" : "transparent",
                      color: selectedMethod === m ? "hsl(var(--p))" : "hsl(var(--fg2))",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontSize: "0.875rem",
                      transition: "all 0.15s",
                    }}
                  >
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>

              {/* Step-by-step */}
              {methodNumber ? (() => {
                const methodDetails = {
                  mpesa: {
                    name: "M-Pesa",
                    ussd: "*150#",
                    app: "My M-Pesa"
                  },
                  emola: {
                    name: "e-Mola",
                    ussd: "*898#",
                    app: "e-Mola"
                  },
                  mkesh: {
                    name: "mKesh",
                    ussd: "*500#",
                    app: "mKesh"
                  }
                }[selectedMethod];

                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
                    {[
                      { n: "1", t: `Abra o ${methodDetails.name} no seu telefone`, d: `Marque ${methodDetails.ussd} ou abra a aplicação ${methodDetails.app}` },
                      { n: "2", t: `Envie ${tiers.find(t => t.id === selectedTier)?.price || "—"} para o número`, d: `${methodNumber} • Nome: ${config?.mpesa_name || "Vitana RSVP"}` },
                      { n: "3", t: "Use o ID do Convite como referência", d: `Referência: ${id.slice(0, 12).toUpperCase()}` },
                      { n: "4", t: "Guarde a referência de transação", d: "Vai precisar dela no próximo passo" },
                    ].map((step, i) => (
                      <div key={i} style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "hsl(var(--p))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.85rem", flexShrink: 0 }}>{step.n}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem" }}>{step.t}</div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem" }}>{step.d}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })() : (
                <div style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem", marginBottom: "1.5rem", padding: "1rem", background: "hsl(var(--bg2))", borderRadius: "1rem" }}>
                  Número de pagamento não configurado. Por favor contacte o suporte.
                </div>
              )}

              {/* Submission form */}
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
                <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.25rem" }}>Confirmar Pagamento</h3>
                <div className="field">
                  <label className="label">O seu número de telemóvel (que efectuou o pagamento)</label>
                  <input
                    type="tel"
                    className="input"
                    placeholder="Ex: 84 XXX XXXX"
                    value={payerPhone}
                    onChange={e => setPayerPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label className="label">Referência da Transação {METHOD_LABELS[selectedMethod]}</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ex: ABC123456"
                    value={transactionRef}
                    onChange={e => setTransactionRef(e.target.value.toUpperCase())}
                    required
                  />
                </div>

                {submitError && (
                  <div style={{ color: "hsl(var(--error))", background: "hsl(var(--error)/0.08)", borderRadius: "0.75rem", padding: "0.75rem 1rem", fontSize: "0.875rem", fontWeight: 500 }}>
                    ⚠️ {submitError}
                  </div>
                )}

                <button type="submit" disabled={submitting || !methodNumber} className="btn btn-primary" style={{ color: "white", padding: "1rem", fontSize: "1rem" }}>
                  {submitting ? <Loader2 className="spin" size={18} /> : <>Submeter Comprovativo <ChevronRight size={18} /></>}
                </button>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", textAlign: "center" }}>
                  <Shield size={11} style={{ verticalAlign: "middle", marginRight: "0.25rem" }} />
                  Os seus dados são tratados de forma segura. A confirmação pode demorar até 24 horas.
                </p>
              </form>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
