"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, CheckCircle, Clock, XCircle,
  Smartphone, Users, Zap, Shield, Loader2, ChevronRight,
  Copy, Check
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
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [pollingStatus, setPollingStatus] = useState(false);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleManualStatusCheck = async () => {
    setPollingStatus(true);
    try {
      const res = await fetch(`/api/payments?invitationId=${id}`);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setPayment(data);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPollingStatus(false);
    }
  };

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

  useEffect(() => {
    if (!payment || payment.status !== "PENDING") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments?invitationId=${id}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.status !== "PENDING") {
            setPayment(data);
          }
        }
      } catch (error) {
        console.error("Error polling payment status:", error);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [payment, id]);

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
            <Clock size={48} color="hsl(45 90% 55%)" style={{ marginBottom: "1rem" }} className="spin-slow" />
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Pagamento em Análise</h2>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.5rem" }}>
              Referência submetida: <strong>{payment.transactionRef}</strong> via <strong>{METHOD_LABELS[payment.method]}</strong>
            </p>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
              A nossa equipa está a validar o pagamento. Esta página atualiza automaticamente quando for confirmado.
            </p>
            <button 
              type="button" 
              disabled={pollingStatus}
              onClick={handleManualStatusCheck}
              className="btn btn-ghost" 
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.25rem", fontSize: "0.875rem", margin: "0 auto" }}
            >
              {pollingStatus ? <Loader2 className="spin" size={16} /> : <Zap size={14} />}
              Verificar Status Agora
            </button>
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

                const rawPrice = tiers.find(t => t.id === selectedTier)?.rawPrice || 0;
                const displayPrice = tiers.find(t => t.id === selectedTier)?.price || "—";
                const cleanAmount = (rawPrice / 100).toString();

                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1.5rem" }}>
                    <style>{`
                      .mobile-only { display: none !important; }
                      @media (max-width: 768px) {
                        .mobile-only { display: inline-flex !important; }
                      }
                      .copy-btn {
                        background: transparent;
                        border: none;
                        cursor: pointer;
                        color: hsl(var(--fg2));
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        padding: 0.25rem;
                        border-radius: 4px;
                        transition: all 0.2s;
                        vertical-align: middle;
                        margin-left: 0.25rem;
                      }
                      .copy-btn:hover {
                        color: hsl(var(--p));
                        background: hsl(var(--border)/0.3);
                      }
                      .copy-btn.copied {
                        color: hsl(145 60% 50%) !important;
                      }
                    `}</style>

                    {/* Step 1 */}
                    <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "hsl(var(--p))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.85rem", flexShrink: 0 }}>1</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem", display: "flex", alignItems: "center", flexWrap: "wrap" }}>
                          Abra o {methodDetails.name} no seu telefone
                          <button 
                            type="button"
                            onClick={() => handleCopy(methodDetails.ussd, "ussd")}
                            className={`copy-btn ${copiedField === "ussd" ? "copied" : ""}`}
                            title="Copiar código USSD"
                          >
                            {copiedField === "ussd" ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                          {copiedField === "ussd" && <span style={{ fontSize: "0.75rem", color: "hsl(145 60% 50%)", marginLeft: "0.5rem" }}>Copiado!</span>}
                        </div>
                        <div style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem" }}>
                          Marque <strong>{methodDetails.ussd}</strong> ou abra a aplicação {methodDetails.app}
                        </div>
                        <div className="mobile-only" style={{ marginTop: "0.5rem" }}>
                          <a 
                            href={`tel:${encodeURIComponent(methodDetails.ussd)}`}
                            className="btn btn-ghost"
                            style={{
                              padding: "0.35rem 0.75rem",
                              fontSize: "0.72rem",
                              borderRadius: "999px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                              textDecoration: "none",
                              fontWeight: 600,
                            }}
                          >
                            <Smartphone size={12} /> Discar {methodDetails.ussd}
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "hsl(var(--p))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.85rem", flexShrink: 0 }}>2</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem", display: "flex", alignItems: "center", flexWrap: "wrap" }}>
                          Envie <strong style={{ color: "hsl(var(--p))", marginLeft: "0.25rem" }}>{displayPrice}</strong> para o número
                          <button 
                            type="button"
                            onClick={() => handleCopy(cleanAmount, "amount")}
                            className={`copy-btn ${copiedField === "amount" ? "copied" : ""}`}
                            title="Copiar valor"
                          >
                            {copiedField === "amount" ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                          {copiedField === "amount" && <span style={{ fontSize: "0.75rem", color: "hsl(145 60% 50%)", marginLeft: "0.5rem" }}>Valor copiado!</span>}
                        </div>
                        <div style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", display: "flex", flexDirection: "column", gap: "0.35rem", marginTop: "0.25rem" }}>
                          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" }}>
                            <span>Número: <strong>{methodNumber}</strong></span>
                            <button 
                              type="button"
                              onClick={() => handleCopy(methodNumber, "phone")}
                              className={`copy-btn ${copiedField === "phone" ? "copied" : ""}`}
                              title="Copiar número"
                            >
                              {copiedField === "phone" ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            {copiedField === "phone" && <span style={{ fontSize: "0.7rem", color: "hsl(145 60% 50%)", marginLeft: "0.5rem" }}>Copiado!</span>}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" }}>
                            <span>Nome: <strong>{config?.mpesa_name || "Vitana RSVP"}</strong></span>
                            <button 
                              type="button"
                              onClick={() => handleCopy(config?.mpesa_name || "Vitana RSVP", "name")}
                              className={`copy-btn ${copiedField === "name" ? "copied" : ""}`}
                              title="Copiar nome do destinatário"
                            >
                              {copiedField === "name" ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            {copiedField === "name" && <span style={{ fontSize: "0.7rem", color: "hsl(145 60% 50%)", marginLeft: "0.5rem" }}>Copiado!</span>}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "hsl(var(--p))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.85rem", flexShrink: 0 }}>3</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem" }}>Guarde a referência de transação</div>
                        <div style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem" }}>Vai precisar dela no próximo passo</div>
                      </div>
                    </div>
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
                  <div style={{ marginTop: "0.25rem", color: "hsl(var(--fg2))", fontSize: "0.78rem", lineHeight: 1.4 }}>
                    {selectedMethod === "mpesa" && (
                      <span>💡 <strong>Dica M-Pesa:</strong> A referência tem 10 caracteres alfanuméricos e encontra-se no início do SMS de confirmação (ex: <em>8G4B2D9F8A</em>).</span>
                    )}
                    {selectedMethod === "emola" && (
                      <span>💡 <strong>Dica e-Mola:</strong> A referência segue após 'Id. Transação' no SMS de confirmação (ex: <em>EM8B4C92A</em>).</span>
                    )}
                    {selectedMethod === "mkesh" && (
                      <span>💡 <strong>Dica mKesh:</strong> A referência de transação encontra-se no SMS de confirmação (ex: <em>MK987654</em>).</span>
                    )}
                  </div>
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
