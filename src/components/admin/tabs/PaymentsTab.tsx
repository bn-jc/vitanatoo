"use client";
import { useState, useEffect } from "react";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

export function PaymentsTab({ onPaymentsCountChange }: { onPaymentsCountChange?: (count: number) => void }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    setPaymentsLoading(true);
    try {
      const res = await fetch("/api/admin/payments");
      if (res.ok) {
        const data = await res.json();
        setPayments(data);
        if (onPaymentsCountChange) {
          onPaymentsCountChange(data.filter((p: any) => p.status === "PENDING").length);
        }
      }
    } catch (err) {
      console.error("Failed to load payments:", err);
    } finally {
      setPaymentsLoading(false);
    }
  };

  const handlePaymentAction = async (paymentId: string, status: "CONFIRMED" | "REJECTED", adminNote?: string) => {
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote })
      });
      if (res.ok) await loadPayments();
    } catch (err) {
      console.error("Payment action failed:", err);
    }
  };

  const filteredPayments = payments.filter(p => 
    p.payerPhone?.includes(search) || 
    p.transactionRef?.toLowerCase().includes(search.toLowerCase())
  );

  if (paymentsLoading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="anim-up">
      {/* Payments stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: "1rem", marginBottom: "2rem" }}>
        {[
          { label: "Total", value: payments.length, color: "hsl(var(--fg))" },
          { label: "Pendentes", value: payments.filter(p => p.status === "PENDING").length, color: "hsl(45 90% 50%)" },
          { label: "Confirmados", value: payments.filter(p => p.status === "CONFIRMED").length, color: "hsl(145 60% 50%)" },
          { label: "Rejeitados", value: payments.filter(p => p.status === "REJECTED").length, color: "hsl(0 80% 60%)" },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.25rem", borderRadius: "1.25rem" }}>
            <div style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", fontWeight: 500 }}>{s.label}</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Search Bar */}
      <div style={{ display: "flex", marginBottom: "1.5rem" }}>
        <div className="search-input-wrapper" style={{ position: "relative", flex: 1, maxWidth: 650 }}>
          <svg style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input
            type="text" placeholder="Procurar pagamentos por MSISDN ou Referência..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", padding: "0.75rem 1rem 0.75rem 2.75rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "999px", color: "hsl(var(--fg))", fontFamily: "var(--font)", fontSize: "0.95rem", outline: "none" }}
          />
        </div>
      </div>

      {/* Payments list */}
      {filteredPayments.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "hsl(var(--fg2))" }}>Sem pagamentos encontrados.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {filteredPayments.map(p => (
            <div key={p.id} style={{ background: "hsl(var(--card))", border: `1px solid ${p.status === "PENDING" ? "hsl(45 90% 55%/0.4)" : p.status === "CONFIRMED" ? "hsl(145 60% 50%/0.3)" : "hsl(0 80% 60%/0.3)"}`, borderRadius: "1.5rem", padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                    <div style={{ fontWeight: 700, fontSize: "1rem" }}>{p.invitation?.brideName} & {p.invitation?.groomName}</div>
                    <span style={{
                      padding: "0.2rem 0.6rem", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700,
                      background: p.status === "PENDING" ? "hsl(45 90% 55%/0.15)" : p.status === "CONFIRMED" ? "hsl(145 60% 50%/0.15)" : "hsl(0 80% 60%/0.15)",
                      color: p.status === "PENDING" ? "hsl(45 90% 40%)" : p.status === "CONFIRMED" ? "hsl(145 60% 40%)" : "hsl(0 80% 50%)"
                    }}>
                      {p.status === "PENDING" ? "⏳ Pendente" : p.status === "CONFIRMED" ? "✅ Confirmado" : "❌ Rejeitado"}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>
                    <span>📱 {p.payerPhone}</span>
                    <span>🏷️ Ref: <strong style={{ color: "hsl(var(--fg))" }}>{p.transactionRef}</strong></span>
                    <span>💰 {(p.amount / 100).toFixed(0)} MZN via {p.method.toUpperCase()}</span>
                    <span>📋 Plano: {p.tier === "tier1" ? "Básico" : p.tier === "tier2" ? "Standard" : "Premium"}</span>
                    <span>🕐 {new Date(p.createdAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                    <span>👤 {p.user?.name || p.user?.phone}</span>
                  </div>
                  {p.adminNote && <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "hsl(var(--fg2))", fontStyle: "italic" }}>Nota: {p.adminNote}</div>}
                </div>
                {p.status === "PENDING" && (
                  <div style={{ display: "flex", gap: "0.5rem", flexShrink: 0 }}>
                    <button
                      onClick={() => handlePaymentAction(p.id, "CONFIRMED")}
                      className="btn"
                      style={{ background: "hsl(145 60% 50%)", color: "white", padding: "0.5rem 1rem", fontSize: "0.82rem", fontWeight: 700, border: "none" }}
                    >
                      <CheckCircle size={14} /> Confirmar
                    </button>
                    <button
                      onClick={() => {
                        const note = prompt("Motivo da rejeição (opcional):");
                        if (note !== null) handlePaymentAction(p.id, "REJECTED", note || undefined);
                      }}
                      className="btn btn-ghost"
                      style={{ color: "hsl(0 80% 60%)", padding: "0.5rem 1rem", fontSize: "0.82rem" }}
                    >
                      <XCircle size={14} /> Rejeitar
                    </button>
                  </div>
                )}
                {p.status === "CONFIRMED" && p.invitationId && (
                  <div style={{ display: "flex", flexShrink: 0 }}>
                    <a
                      href={`/dashboard/receipt/${p.invitationId}`}
                      target="_blank" rel="noopener noreferrer"
                      className="btn btn-ghost"
                      style={{ color: "hsl(var(--fg))", padding: "0.5rem 1rem", fontSize: "0.82rem", border: "1px solid hsl(var(--border))" }}
                    >
                      📄 Ver Recibo
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
