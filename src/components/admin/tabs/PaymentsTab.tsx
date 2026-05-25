"use client";
import { useState, useEffect } from "react";
import { Loader2, CheckCircle, XCircle, Download, Calendar, Filter, DollarSign, BarChart2, ChevronDown, ChevronUp } from "lucide-react";

type DateRangeType = "ALL" | "TODAY" | "WEEK" | "MONTH" | "CUSTOM";
type StatusFilterType = "ALL" | "PENDING" | "CONFIRMED" | "REJECTED";

export function PaymentsTab({ onPaymentsCountChange }: { onPaymentsCountChange?: (count: number) => void }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Filters State
  const [dateRange, setDateRange] = useState<DateRangeType>("ALL");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>("ALL");
  const [isFinancialCollapsed, setIsFinancialCollapsed] = useState(true);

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

  // 1. DYNAMIC DATE-RANGE FILTERING FOR METRICS
  const getPaymentsByDateRange = (list: any[]) => {
    if (dateRange === "ALL") return list;
    const now = new Date();

    if (dateRange === "TODAY") {
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return list.filter(p => new Date(p.createdAt) >= todayStart);
    }
    if (dateRange === "WEEK") {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return list.filter(p => new Date(p.createdAt) >= weekAgo);
    }
    if (dateRange === "MONTH") {
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);
      return list.filter(p => new Date(p.createdAt) >= monthAgo);
    }
    if (dateRange === "CUSTOM") {
      const start = customStartDate ? new Date(customStartDate) : null;
      const end = customEndDate ? new Date(customEndDate) : null;
      if (end) {
        end.setHours(23, 59, 59, 999);
      }
      return list.filter(p => {
        const pDate = new Date(p.createdAt);
        if (start && pDate < start) return false;
        if (end && pDate > end) return false;
        return true;
      });
    }
    return list;
  };

  // Base list of payments matching the chosen date range (for metrics)
  const dateFilteredPayments = getPaymentsByDateRange(payments);

  // Confirmed payments for revenue math within that period
  const confirmedPayments = dateFilteredPayments.filter(p => p.status === "CONFIRMED");

  // Metrics math (strictly matching the date range!)
  const totalRevenue = confirmedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  
  // Average Transaction Value
  const avgAmount = confirmedPayments.length > 0 ? totalRevenue / confirmedPayments.length : 0;

  // Tier Breakdown (Revenue)
  const tierStats = confirmedPayments.reduce((acc, p) => {
    const tier = p.tier || "tier1";
    acc[tier] = (acc[tier] || 0) + (p.amount || 0);
    return acc;
  }, {} as Record<string, number>);

  const t1Amt = (tierStats.tier1 || 0) / 100;
  const t2Amt = (tierStats.tier2 || 0) / 100;
  const t3Amt = (tierStats.tier3 || 0) / 100;
  const grandTotal = t1Amt + t2Amt + t3Amt;

  // Tier Breakdown (Volume / Popularity)
  const tierCounts = confirmedPayments.reduce((acc, p) => {
    const tier = p.tier || "tier1";
    acc[tier] = (acc[tier] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const t1Count = tierCounts.tier1 || 0;
  const t2Count = tierCounts.tier2 || 0;
  const t3Count = tierCounts.tier3 || 0;
  const totalCount = t1Count + t2Count + t3Count;

  // 2. DYNAMIC TABLE LIST FILTERS (DATE + STATUS + SEARCH)
  const finalFilteredList = dateFilteredPayments
    .filter(p => {
      if (statusFilter === "ALL") return true;
      return p.status === statusFilter;
    })
    .filter(p => {
      if (!search.trim()) return true;
      const term = search.toLowerCase();
      return (
        p.payerPhone?.includes(term) ||
        p.transactionRef?.toLowerCase().includes(term) ||
        p.user?.name?.toLowerCase().includes(term) ||
        p.invitation?.brideName?.toLowerCase().includes(term) ||
        p.invitation?.groomName?.toLowerCase().includes(term)
      );
    });

  // CSV Export Matches exactly what is currently filtered on-screen!
  const handleExportCSV = () => {
    const headers = [
      "ID do Pagamento",
      "Nome do Utilizador",
      "Telemóvel do Registo",
      "Telemóvel do Pagamento",
      "Referência",
      "Valor (MT)",
      "Plano",
      "Estado",
      "Data"
    ];

    const rows = finalFilteredList.map(p => {
      const dateStr = new Date(p.createdAt).toLocaleString("pt-PT");
      const valorMT = (p.amount / 100).toFixed(2);
      const planName = p.tier === "tier3" ? "Premium" : p.tier === "tier2" ? "Standard" : "Básico";
      const statusMap: Record<string, string> = {
        PENDING: "Pendente",
        CONFIRMED: "Confirmado",
        REJECTED: "Rejeitado"
      };
      const estado = statusMap[p.status] || p.status;

      return [
        p.id,
        p.user?.name || "N/A",
        p.user?.phone || "N/A",
        p.payerPhone || "N/A",
        p.transactionRef || "N/A",
        valorMT,
        planName,
        estado,
        `"${dateStr}"`
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => {
        const safeCell = String(cell).replace(/"/g, '""');
        return safeCell.includes(",") || safeCell.includes("\n") ? `"${safeCell}"` : safeCell;
      }).join(","))
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `relatorio_pagamentos_filtrado_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (paymentsLoading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="anim-up">
      {/* 🟢 TOP LEVEL SUMMARY & STATS BAR */}
      <div className="admin-stats-grid">
        {[
          { label: "Todos", value: payments.length, color: "hsl(var(--fg))" },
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

      {/* 🟢 1. DYNAMIC DATE-RANGE FILTER PANEL */}
      <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar size={18} color="hsl(var(--p))" />
            <h4 style={{ fontWeight: 700, fontSize: "0.95rem", margin: 0 }}>Período do Relatório Financeiro</h4>
          </div>
          {dateRange !== "ALL" && (
            <button 
              onClick={() => { setDateRange("ALL"); setCustomStartDate(""); setCustomEndDate(""); }} 
              style={{ background: "none", border: "none", color: "hsl(var(--p))", cursor: "pointer", fontSize: "0.8rem", fontWeight: 700 }}
            >
              Limpar Filtro de Data
            </button>
          )}
        </div>
        
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
          {[
            { id: "ALL", label: "Tudo" },
            { id: "TODAY", label: "Hoje (24h)" },
            { id: "WEEK", label: "Últimos 7 dias" },
            { id: "MONTH", label: "Últimos 30 dias" },
            { id: "CUSTOM", label: "Personalizado 📅" },
          ].map(opt => (
            <button
              key={opt.id}
              onClick={() => setDateRange(opt.id as DateRangeType)}
              className={`btn ${dateRange === opt.id ? "btn-primary" : "btn-ghost"}`}
              style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem", borderRadius: "999px", color: dateRange === opt.id ? "white" : undefined }}
            >
              {opt.label}
            </button>
          ))}

          {dateRange === "CUSTOM" && (
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginLeft: "0.5rem", flexWrap: "wrap" }}>
              <input 
                type="date" 
                className="input" 
                value={customStartDate} 
                onChange={e => setCustomStartDate(e.target.value)} 
                style={{ padding: "0.3rem 0.6rem", fontSize: "0.82rem", width: 130, borderRadius: "8px" }} 
              />
              <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>até</span>
              <input 
                type="date" 
                className="input" 
                value={customEndDate} 
                onChange={e => setCustomEndDate(e.target.value)} 
                style={{ padding: "0.3rem 0.6rem", fontSize: "0.82rem", width: 130, borderRadius: "8px" }} 
              />
            </div>
          )}
        </div>
      </div>

      {/* 🟢 FINANCIAL & POPULARITY METRICS SECTION */}
      <div style={{ background: "linear-gradient(135deg, hsl(var(--card)), hsl(var(--bg)))", border: "1px solid hsl(var(--border))", borderRadius: "1.75rem", padding: "1.5rem 1.75rem", marginBottom: "2rem", boxShadow: "0 10px 30px -10px rgba(0,0,0,0.04)" }}>
        <div 
          onClick={() => setIsFinancialCollapsed(!isFinancialCollapsed)}
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", flexWrap: "wrap", gap: "1rem" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <BarChart2 size={18} color="hsl(var(--p))" />
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
              📊 Relatório Financeiro Filtrado
              {isFinancialCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </h3>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }} onClick={e => e.stopPropagation()}>
            <button
              onClick={handleExportCSV}
              className="btn btn-ghost hover-scale"
              style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", borderRadius: "999px", background: "hsl(var(--card2))", color: "hsl(var(--fg))", border: "1px solid hsl(var(--border))", display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <Download size={14} /> Exportar CSV Filtrado
            </button>
            <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", background: "hsl(var(--card2))", padding: "0.4rem 1rem", borderRadius: "999px", fontWeight: 600, border: "1px solid hsl(var(--border))" }}>Moeda: MZN (Metical)</span>
          </div>
        </div>
        
        {!isFinancialCollapsed && (
          <div style={{ marginTop: "1.5rem" }}>
            {/* Metric Cards Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem", marginBottom: "1.75rem" }}>
              {[
                { label: "Receita Confirmada", value: (totalRevenue / 100).toLocaleString("pt-PT") + " MT", desc: "No período selecionado", color: "hsl(145 60% 50%)" },
                { label: "Média Transação", value: (avgAmount / 100).toLocaleString("pt-PT", { maximumFractionDigits: 0 }) + " MT", desc: "Valor médio da transacção", color: "hsl(200 80% 50%)" },
                { label: "Transações Efetuadas", value: confirmedPayments.length, desc: "Vendas confirmadas", color: "hsl(var(--p))" },
              ].map((m, i) => (
                <div key={i} style={{ background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem", padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                  <div style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>{m.label}</div>
                  <div style={{ fontSize: "1.6rem", fontWeight: 800, color: m.color }}>{m.value}</div>
                  <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>{m.desc}</div>
                </div>
              ))}
            </div>

            {/* Tier Distribution Progress Bars */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "2rem" }}>
              {/* Revenue Distribution */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", fontWeight: 600, color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
                  <span>Faturação por Plano (MZN)</span>
                  <span>Total: {(totalRevenue / 100).toLocaleString("pt-PT")} MT</span>
                </div>

                {grandTotal > 0 ? (
                  <div>
                    <div style={{ height: 10, background: "hsl(var(--border))", borderRadius: "999px", display: "flex", overflow: "hidden", marginBottom: "1rem" }}>
                      <div style={{ width: `${(t1Amt / grandTotal) * 100}%`, background: "hsl(200 80% 50%)", transition: "width 0.5s" }} />
                      <div style={{ width: `${(t2Amt / grandTotal) * 100}%`, background: "hsl(var(--p))", transition: "width 0.5s" }} />
                      <div style={{ width: `${(t3Amt / grandTotal) * 100}%`, background: "hsl(145 60% 50%)", transition: "width 0.5s" }} />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.8rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(200 80% 50%)" }} />
                        <span style={{ color: "hsl(var(--fg2))" }}>Básico: <strong style={{ color: "hsl(var(--fg))" }}>{t1Amt.toLocaleString("pt-PT")} MT</strong> ({((t1Amt / grandTotal) * 100).toFixed(0)}%)</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(var(--p))" }} />
                        <span style={{ color: "hsl(var(--fg2))" }}>Standard: <strong style={{ color: "hsl(var(--fg))" }}>{t2Amt.toLocaleString("pt-PT")} MT</strong> ({((t2Amt / grandTotal) * 100).toFixed(0)}%)</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(145 60% 50%)" }} />
                        <span style={{ color: "hsl(var(--fg2))" }}>Premium: <strong style={{ color: "hsl(var(--fg))" }}>{t3Amt.toLocaleString("pt-PT")} MT</strong> ({((t3Amt / grandTotal) * 100).toFixed(0)}%)</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", fontStyle: "italic", padding: "1rem 0" }}>Nenhum pagamento confirmado neste período.</div>
                )}
              </div>

              {/* Popularity / Volume Distribution */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", fontWeight: 600, color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
                  <span>Popularidade por Plano (Quantidade)</span>
                  <span>Total: {totalCount} {totalCount === 1 ? "venda" : "vendas"}</span>
                </div>

                {totalCount > 0 ? (
                  <div>
                    <div style={{ height: 10, background: "hsl(var(--border))", borderRadius: "999px", display: "flex", overflow: "hidden", marginBottom: "1rem" }}>
                      <div style={{ width: `${(t1Count / totalCount) * 100}%`, background: "hsl(200 80% 50%)", transition: "width 0.5s" }} />
                      <div style={{ width: `${(t2Count / totalCount) * 100}%`, background: "hsl(var(--p))", transition: "width 0.5s" }} />
                      <div style={{ width: `${(t3Count / totalCount) * 100}%`, background: "hsl(145 60% 50%)", transition: "width 0.5s" }} />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.8rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(200 80% 50%)" }} />
                        <span style={{ color: "hsl(var(--fg2))" }}>Básico: <strong style={{ color: "hsl(var(--fg))" }}>{t1Count} {t1Count === 1 ? "compra" : "compras"}</strong> ({((t1Count / totalCount) * 100).toFixed(0)}%)</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(var(--p))" }} />
                        <span style={{ color: "hsl(var(--fg2))" }}>Standard: <strong style={{ color: "hsl(var(--fg))" }}>{t2Count} {t2Count === 1 ? "compra" : "compras"}</strong> ({((t2Count / totalCount) * 100).toFixed(0)}%)</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(145 60% 50%)" }} />
                        <span style={{ color: "hsl(var(--fg2))" }}>Premium: <strong style={{ color: "hsl(var(--fg))" }}>{t3Count} {t3Count === 1 ? "compra" : "compras"}</strong> ({((t3Count / totalCount) * 100).toFixed(0)}%)</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", fontStyle: "italic", padding: "1rem 0" }}>Nenhum pagamento confirmado neste período.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 🟢 2. QUICK STATUS-FILTER TABS & SEARCH BAR */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1.5rem" }}>
        
        {/* Status Pill Selectors */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid hsl(var(--border))", paddingBottom: "0.75rem" }}>
          {[
            { id: "ALL", label: "Todos", count: dateFilteredPayments.length },
            { id: "PENDING", label: "Pendentes ⏳", count: dateFilteredPayments.filter(p => p.status === "PENDING").length, color: "hsl(45 90% 50%)" },
            { id: "CONFIRMED", label: "Confirmados ✅", count: dateFilteredPayments.filter(p => p.status === "CONFIRMED").length, color: "hsl(145 60% 50%)" },
            { id: "REJECTED", label: "Rejeitados ❌", count: dateFilteredPayments.filter(p => p.status === "REJECTED").length, color: "hsl(0 80% 60%)" },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as StatusFilterType)}
              className={`btn ${statusFilter === tab.id ? "btn-primary" : "btn-ghost"}`}
              style={{
                fontSize: "0.85rem",
                padding: "0.45rem 1rem",
                borderRadius: "999px",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                color: statusFilter === tab.id ? "white" : tab.color || undefined
              }}
            >
              <span>{tab.label}</span>
              <span style={{
                background: statusFilter === tab.id ? "rgba(255,255,255,0.25)" : "hsl(var(--border))",
                color: statusFilter === tab.id ? "white" : "hsl(var(--fg))",
                borderRadius: "999px",
                padding: "0.05rem 0.4rem",
                fontSize: "0.72rem",
                fontWeight: 800
              }}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div style={{ display: "flex" }}>
          <div className="search-input-wrapper" style={{ position: "relative", flex: 1, maxWidth: 650 }}>
            <svg style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text" placeholder="Procurar por noivos, titular, MSISDN ou Referência..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: "100%", padding: "0.75rem 1rem 0.75rem 2.75rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "999px", color: "hsl(var(--fg))", fontFamily: "var(--font)", fontSize: "0.95rem", outline: "none" }}
            />
          </div>
        </div>

      </div>

      {/* 🟢 PAYMENTS LISTING */}
      {finalFilteredList.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "hsl(var(--fg2))", fontStyle: "italic", background: "hsl(var(--card))", borderRadius: "1.5rem", border: "1px solid hsl(var(--border))" }}>
          Nenhum pagamento corresponde aos filtros ativos.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {finalFilteredList.map(p => (
            <div key={p.id} style={{ background: "hsl(var(--card))", border: `1px solid ${p.status === "PENDING" ? "hsl(45 90% 55%/0.4)" : p.status === "CONFIRMED" ? "hsl(145 60% 50%/0.3)" : "hsl(0 80% 60%/0.3)"}`, borderRadius: "1.5rem", padding: "1.5rem" }}>
              <div className="payment-item-header">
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
                  <div className="payment-action-buttons">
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
                  <div className="payment-action-buttons">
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
