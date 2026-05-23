"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart, Users, Calendar, ArrowLeft, Shield, Trash2, Search,
  CheckCircle, ShieldAlert, Award, Star, Loader2, LogOut, Palette, User, Plus, ChevronDown, HardDrive,
  CreditCard, Settings, XCircle, Clock, Zap, Smartphone, Save
} from "lucide-react";
import { getCurrentUser, logoutUser, type User as ClientUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";

interface UserWithCount {
  id: string;
  phone: string;
  name: string | null;
  role: string;
  createdAt: string;
  spaceUsed?: number;
  _count: {
    invitations: number;
  };
}

interface AdminStats {
  totalUsers: number;
  totalInvitations: number;
  totalGuests: number;
  confirmedGuests: number;
  totalSpaceUsed: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);
  const [users, setUsers] = useState<UserWithCount[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [addAdminLoading, setAddAdminLoading] = useState(false);
  const [addAdminError, setAddAdminError] = useState<string | null>(null);
  const [addAdminForm, setAddAdminForm] = useState({ name: "", phone: "", password: "" });
  const [expandedUsers, setExpandedUsers] = useState<Record<string, boolean>>({});

  const toggleUserExpand = (userId: string) => {
    setExpandedUsers(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  // R2 Storage Audit states
  const [activeTab, setActiveTab] = useState<"users" | "r2" | "templates" | "payments" | "config">("users");

  // Payments tab state
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  // Config tab state
  const [configForm, setConfigForm] = useState<Record<string, string>>({});
  const [configLoading, setConfigLoading] = useState(false);
  const [configSaving, setConfigSaving] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditMetrics, setAuditMetrics] = useState<{
    totalFiles: number;
    totalSize: number;
    orphanCount: number;
    orphanSize: number;
  } | null>(null);
  const [orphans, setOrphans] = useState<{
    key: string;
    size: number;
    lastModified: string;
  }[]>([]);
  const [cleaning, setCleaning] = useState(false);
  const [showCleanConfirmation, setShowCleanConfirmation] = useState(false);

  // Templates state
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [tmplList, setTmplList] = useState<any[]>([]);
  const [tmplMetadata, setTmplMetadata] = useState<Record<string, { isActive: boolean; isPremium: boolean }>>({});
  const [tmplPopularity, setTmplPopularity] = useState<Record<string, number>>({});

  useEffect(() => {
    async function loadData() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      if (user.role !== "ADMIN") {
        router.push("/dashboard");
        return;
      }
      setCurrentUser(user);

      try {
        const res = await fetch("/api/admin/users");
        if (res.ok) {
          const data = await res.json();
          setUsers(data.users);
          setStats(data.stats);
        }
      } catch (error) {
        console.error("Failed to load admin data:", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [router]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddAdminLoading(true);
    setAddAdminError(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addAdminForm)
      });

      if (res.ok) {
        const newAdmin = await res.json();
        setUsers(prev => [newAdmin, ...prev]);
        setShowAddAdminModal(false);
        setAddAdminForm({ name: "", phone: "", password: "" });

        // Update stats
        const statsRes = await fetch("/api/admin/users");
        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data.stats);
        }
      } else {
        const data = await res.json();
        setAddAdminError(data.error || "Erro ao registar o administrador.");
      }
    } catch (err) {
      setAddAdminError("Erro de conexão. Tente novamente.");
    } finally {
      setAddAdminLoading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const loadPayments = async () => {
    setPaymentsLoading(true);
    try {
      const res = await fetch("/api/admin/payments");
      if (res.ok) setPayments(await res.json());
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

  const loadConfig = async () => {
    setConfigLoading(true);
    try {
      const res = await fetch("/api/admin/config");
      if (res.ok) setConfigForm(await res.json());
    } catch (err) {
      console.error("Failed to load config:", err);
    } finally {
      setConfigLoading(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaving(true);
    setConfigSaved(false);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configForm)
      });
      if (res.ok) {
        setConfigSaved(true);
        setTimeout(() => setConfigSaved(false), 3000);
      }
    } catch (err) {
      console.error("Config save failed:", err);
    } finally {
      setConfigSaving(false);
    }
  };

  const loadAuditData = async () => {
    setAuditLoading(true);
    try {
      const res = await fetch("/api/admin/r2");
      if (res.ok) {
        const data = await res.json();
        setAuditMetrics(data.metrics);
        setOrphans(data.orphans);
      }
    } catch (err) {
      console.error("Failed to fetch R2 audit details:", err);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleCleanup = async () => {
    if (orphans.length === 0) return;
    setCleaning(true);
    setShowCleanConfirmation(false);
    try {
      const res = await fetch("/api/admin/r2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys: orphans.map(o => o.key) })
      });
      if (res.ok) {
        alert("Limpeza efetuada com sucesso!");
        loadAuditData();
      } else {
        const data = await res.json();
        alert(data.error || "Erro durante a limpeza");
      }
    } catch (err) {
      console.error("Orphan cleanup failed:", err);
    } finally {
      setCleaning(false);
    }
  };

  const loadTemplatesData = async () => {
    setTemplatesLoading(true);
    try {
      const res = await fetch("/api/admin/templates");
      if (res.ok) {
        const data = await res.json();
        setTmplList(data.templates);
        setTmplMetadata(data.metadata);
        setTmplPopularity(data.popularity);
      }
    } catch (err) {
      console.error("Failed to load templates configs:", err);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleToggleTemplate = async (templateId: string, field: "isActive" | "isPremium", currentValue: boolean) => {
    const updatedValue = !currentValue;
    
    // Optimistic UI update
    setTmplMetadata(prev => ({
      ...prev,
      [templateId]: {
        ...prev[templateId],
        [field]: updatedValue
      }
    }));

    try {
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          [field]: updatedValue
        })
      });
      if (!res.ok) {
        // Rollback on error
        setTmplMetadata(prev => ({
          ...prev,
          [templateId]: {
            ...prev[templateId],
            [field]: currentValue
          }
        }));
        alert("Erro ao atualizar a configuração do template.");
      }
    } catch (err) {
      // Rollback on error
      setTmplMetadata(prev => ({
        ...prev,
        [templateId]: {
          ...prev[templateId],
          [field]: currentValue
        }
      }));
      console.error("Template update error:", err);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.id !== userId));
        setConfirmDelete(null);
        
        // Refresh metrics
        const statsRes = await fetch("/api/admin/users");
        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data.stats);
        }
      } else {
        const data = await res.json();
        alert(data.error || "Erro ao eliminar o utilizador");
      }
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const logout = async () => {
    await logoutUser();
    router.push("/login");
  };

  const filteredUsers = users.filter(u => {
    const term = search.toLowerCase();
    return (
      (u.name || "").toLowerCase().includes(term) ||
      u.phone.includes(term)
    );
  });

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .desktop-only { display: block; }
        .mobile-only { display: none; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; }
        .templates-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; }
        .responsive-key { word-break: break-all; white-space: normal; font-size: 0.85rem; font-family: monospace; color: hsl(var(--fg)); }
        
        @media (max-width: 768px) {
          .desktop-only { display: none !important; }
          .mobile-only { display: block !important; }
          .search-bar-container { flex-direction: column !important; align-items: stretch !important; width: 100% !important; }
          .search-input-wrapper { width: 100% !important; }
          .add-admin-btn { width: 100% !important; justify-content: center !important; }
          .stats-summary { width: 100% !important; text-align: left !important; margin-top: 0.5rem; }
          .modal-container { padding: 1.5rem !important; border-radius: 1.5rem !important; }
          .stats-grid { grid-template-columns: 1fr !important; }
          .templates-grid { grid-template-columns: 1fr !important; }
          
          /* Make action cards wrap gracefully */
          .action-card-inner { flex-direction: column !important; align-items: stretch !important; text-align: center !important; }
          .action-card-buttons { flex-direction: column !important; width: 100% !important; gap: 0.75rem !important; }
          .action-card-buttons button { width: 100% !important; }
          
          /* Tab selector stacked layout on mobile */
          .tab-selector { flex-direction: column !important; gap: 0.5rem !important; border-bottom: none !important; padding-bottom: 0 !important; }
          .tab-selector button { width: 100% !important; justify-content: flex-start !important; }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
            <span className="badge badge-pending" style={{ marginLeft: "0.5rem", fontSize: "0.7rem", padding: "0.15rem 0.5rem" }}>Admin</span>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <Link href="/dashboard/profile" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
              <User size={15} /> <span className="hide-mobile">Perfil</span>
            </Link>
            <button className="btn btn-ghost" style={{ padding: "0.5rem 0.75rem", fontSize: "0.875rem", color: "hsl(var(--error))" }} onClick={logout}>
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main">
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", gap: "1.5rem" }}>
            <div className="brand-icon spin" style={{ width: "4rem", height: "4rem" }}>
              <Heart fill="white" color="white" size={24} />
            </div>
            <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A carregar a consola administrativa...</p>
          </div>
        ) : (
          <>
            {/* Title Block */}
            <div style={{ marginBottom: "2.5rem" }}>
              <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(1.75rem, 4vw, 2.5rem)", fontWeight: 700, marginBottom: "0.4rem" }}>
                Painel Administrativo
              </h1>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
                Acompanhe o crescimento da plataforma e controle os utilizadores registados.
              </p>
            </div>

            {/* Stats Overview */}
            {stats && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem", marginBottom: "2.5rem" }}>
                <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--p))" }}>
                    <Users size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Total Utilizadores</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.totalUsers}</div>
                  </div>
                </div>

                <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(145 60% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(145 60% 50%)" }}>
                    <Calendar size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Total Convites</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.totalInvitations}</div>
                  </div>
                </div>

                <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(280 80% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(280 80% 50%)" }}>
                    <HardDrive size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Armazenamento R2</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{formatSize(stats.totalSpaceUsed || 0)}</div>
                  </div>
                </div>

                <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(45 90% 55%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(45 90% 55%)" }}>
                    <Heart size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Convidados RSVP</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.totalGuests}</div>
                  </div>
                </div>

                <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(200 80% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(200 80% 50%)" }}>
                    <CheckCircle size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Confirmados</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.confirmedGuests}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Selector */}
            <div className="tab-selector" style={{ display: "flex", gap: "0.75rem", borderBottom: "1px solid hsl(var(--border))", paddingBottom: "1rem", marginBottom: "2rem", marginTop: "2rem", flexWrap: "wrap" }}>
              <button onClick={() => setActiveTab("users")} className={`btn ${activeTab === "users" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "users" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Users size={16} /> Utilizadores
              </button>
              <button onClick={() => { setActiveTab("r2"); loadAuditData(); }} className={`btn ${activeTab === "r2" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "r2" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <ShieldAlert size={16} /> Auditoria R2
              </button>
              <button onClick={() => { setActiveTab("templates"); loadTemplatesData(); }} className={`btn ${activeTab === "templates" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "templates" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Palette size={16} /> Templates
              </button>
              <button onClick={() => { setActiveTab("payments"); loadPayments(); }} className={`btn ${activeTab === "payments" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "payments" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <CreditCard size={16} /> Pagamentos
                {payments.filter(p => p.status === "PENDING").length > 0 && (
                  <span style={{ background: "hsl(45 90% 55%)", color: "white", borderRadius: "999px", padding: "0.1rem 0.4rem", fontSize: "0.65rem", fontWeight: 800 }}>
                    {payments.filter(p => p.status === "PENDING").length}
                  </span>
                )}
              </button>
              <button onClick={() => { setActiveTab("config"); loadConfig(); }} className={`btn ${activeTab === "config" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "config" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Settings size={16} /> Configurações
              </button>
            </div>

            {activeTab === "users" && (
              <>
                {/* User Search & Filters */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", gap: "1rem", flexWrap: "wrap" }}>
                  <div className="search-bar-container" style={{ display: "flex", gap: "1rem", flex: 1, maxWidth: 650 }}>
                <div className="search-input-wrapper" style={{ position: "relative", flex: 1 }}>
                  <Search size={16} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} />
                  <input
                    type="text" placeholder="Procurar utilizadores por nome ou telemóvel..."
                    value={search} onChange={e => setSearch(e.target.value)}
                    style={{ width: "100%", padding: "0.75rem 1rem 0.75rem 2.75rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "999px", color: "hsl(var(--fg))", fontFamily: "var(--font)", fontSize: "0.95rem", outline: "none" }}
                  />
                </div>
                <button
                  onClick={() => setShowAddAdminModal(true)}
                  className="btn btn-primary hover-scale add-admin-btn"
                  style={{ padding: "0.75rem 1.5rem", borderRadius: "999px", color: "white", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}
                >
                  <Plus size={16} /> Adicionar Admin
                </button>
              </div>
              <div className="stats-summary" style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontWeight: 500 }}>
                A mostrar {filteredUsers.length} de {users.length} utilizadores
              </div>
            </div>

            {/* Users Table / Management List (Desktop Only) */}
            <div className="desktop-only" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.02)" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid hsl(var(--border))", background: "hsl(var(--bg)/0.5)" }}>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Utilizador</th>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Telemóvel</th>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Função</th>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Convites</th>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Espaço R2</th>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Criado em</th>
                      <th style={{ padding: "1.25rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "right" }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((u) => {
                        const isMe = u.id === currentUser?.id;
                        const dateStr = new Date(u.createdAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
                        
                        return (
                          <tr key={u.id} style={{ borderBottom: "1px solid hsl(var(--border)/0.5)", transition: "background 0.2s" }} className="table-row-hover">
                            <td style={{ padding: "1.25rem 1.5rem" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                                <div style={{ width: "2.5rem", height: "2.5rem", borderRadius: "50%", background: u.role === "ADMIN" ? "hsl(var(--p)/0.15)" : "hsl(var(--fg2)/0.15)", display: "flex", alignItems: "center", justifyContent: "center", color: u.role === "ADMIN" ? "hsl(var(--p))" : "hsl(var(--fg))" }}>
                                  {u.role === "ADMIN" ? <Shield size={16} /> : <User size={16} />}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 600, color: "hsl(var(--fg))", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                                    {u.name || "Sem nome"}
                                    {isMe && <span className="badge badge-confirmed" style={{ fontSize: "0.6rem", padding: "0.1rem 0.4rem" }}>Tu</span>}
                                  </div>
                                  <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>ID: {u.id}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: "1.25rem 1.5rem", fontWeight: 500, color: "hsl(var(--fg))" }}>{u.phone}</td>
                            <td style={{ padding: "1.25rem 1.5rem" }}>
                              {u.role === "ADMIN" ? (
                                <span className="badge badge-pending" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.25rem 0.75rem" }}>
                                  <Shield size={12} /> ADMIN
                                </span>
                              ) : (
                                <span className="badge badge-draft" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.25rem 0.75rem", background: "hsl(var(--fg2)/0.1)", color: "hsl(var(--fg2))" }}>
                                  <User size={12} /> USER
                                </span>
                              )}
                            </td>
                            <td style={{ padding: "1.25rem 1.5rem", fontWeight: 700, color: "hsl(var(--p))" }}>
                              {u._count.invitations}
                            </td>
                            <td style={{ padding: "1.25rem 1.5rem", color: "hsl(var(--fg))", fontSize: "0.875rem", fontWeight: 500 }}>
                              {formatSize(u.spaceUsed || 0)}
                            </td>
                            <td style={{ padding: "1.25rem 1.5rem", color: "hsl(var(--fg2))", fontSize: "0.875rem" }}>{dateStr}</td>
                            <td style={{ padding: "1.25rem 1.5rem", textAlign: "right" }}>
                              {isMe ? (
                                <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", fontStyle: "italic" }}>Bloqueado</span>
                              ) : (
                                <button
                                  onClick={() => setConfirmDelete(u.id)}
                                  style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "hsl(0 80% 60%)",
                                    cursor: "pointer",
                                    padding: "0.5rem",
                                    borderRadius: "50%",
                                    transition: "background 0.2s"
                                  }}
                                  className="delete-btn-hover"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} style={{ padding: "4rem 2rem", textAlign: "center", color: "hsl(var(--fg2))" }}>
                          Nenhum utilizador correspondente encontrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Users Cards (Mobile Only) */}
            <div className="mobile-only" style={{ display: "none" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((u) => {
                    const isMe = u.id === currentUser?.id;
                    const dateStr = new Date(u.createdAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
                    const isExpanded = !!expandedUsers[u.id];
                    
                    return (
                      <div 
                        key={u.id} 
                        style={{ 
                          background: "hsl(var(--card))", 
                          border: "1px solid hsl(var(--border))", 
                          borderRadius: "1.5rem", 
                          padding: "1.25rem", 
                          boxShadow: "0 4px 20px rgba(0,0,0,0.01)",
                          cursor: "pointer",
                          transition: "border-color 0.2s, background 0.2s"
                        }}
                        onClick={() => toggleUserExpand(u.id)}
                        className="mobile-user-card"
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <div style={{ width: "2.5rem", height: "2.5rem", borderRadius: "50%", background: u.role === "ADMIN" ? "hsl(var(--p)/0.15)" : "hsl(var(--fg2)/0.15)", display: "flex", alignItems: "center", justifyContent: "center", color: u.role === "ADMIN" ? "hsl(var(--p))" : "hsl(var(--fg))" }}>
                              {u.role === "ADMIN" ? <Shield size={16} /> : <User size={16} />}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: "hsl(var(--fg))", display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
                                {u.name || "Sem nome"}
                                {isMe && <span className="badge badge-confirmed" style={{ fontSize: "0.6rem", padding: "0.1rem 0.4rem" }}>Tu</span>}
                              </div>
                              <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>ID: {u.id}</div>
                            </div>
                          </div>
                          
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            {u.role === "ADMIN" ? (
                              <span className="badge badge-pending" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.2rem 0.6rem", fontSize: "0.75rem" }}>
                                <Shield size={10} /> ADMIN
                              </span>
                            ) : (
                              <span className="badge badge-draft" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.2rem 0.6rem", fontSize: "0.75rem", background: "hsl(var(--fg2)/0.1)", color: "hsl(var(--fg2))" }}>
                                <User size={10} /> USER
                              </span>
                            )}
                            <ChevronDown 
                              size={16} 
                              style={{ 
                                color: "hsl(var(--fg2))", 
                                transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)", 
                                transition: "transform 0.2s" 
                              }} 
                            />
                          </div>
                        </div>
                        
                        {isExpanded && (
                          <div 
                            style={{ marginTop: "1rem" }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem", borderTop: "1px solid hsl(var(--border)/0.5)", borderBottom: "1px solid hsl(var(--border)/0.5)", padding: "0.75rem 0", marginBottom: "1rem", fontSize: "0.85rem" }}>
                              <div>
                                <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", marginBottom: "0.15rem" }}>Telemóvel</div>
                                <div style={{ fontWeight: 500, color: "hsl(var(--fg))" }}>{u.phone}</div>
                              </div>
                              <div>
                                <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", marginBottom: "0.15rem" }}>Convites</div>
                                <div style={{ fontWeight: 700, color: "hsl(var(--p))" }}>{u._count.invitations}</div>
                              </div>
                              <div>
                                <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", marginBottom: "0.15rem" }}>Espaço R2</div>
                                <div style={{ fontWeight: 600, color: "hsl(var(--fg))" }}>{formatSize(u.spaceUsed || 0)}</div>
                              </div>
                            </div>
                            
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", flexWrap: "wrap", gap: "0.5rem" }}>
                              <div style={{ color: "hsl(var(--fg2))" }}>
                                Criado em {dateStr}
                              </div>
                              <div>
                                {isMe ? (
                                  <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", fontStyle: "italic" }}>Bloqueado</span>
                                ) : (
                                  <button
                                    onClick={() => setConfirmDelete(u.id)}
                                    style={{
                                      background: "hsl(0 80% 60%/0.1)",
                                      border: "none",
                                      color: "hsl(0 80% 60%)",
                                      cursor: "pointer",
                                      padding: "0.4rem 0.8rem",
                                      borderRadius: "999px",
                                      fontSize: "0.75rem",
                                      fontWeight: 600,
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "0.25rem",
                                      transition: "background 0.2s"
                                    }}
                                    className="delete-btn-hover"
                                  >
                                    <Trash2 size={12} /> Eliminar
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: "4rem 2rem", textAlign: "center", color: "hsl(var(--fg2))", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem" }}>
                    Nenhum utilizador correspondente encontrado.
                  </div>
                )}
              </div>
            </div>
              </>
            )}

            {activeTab === "r2" && (
              <div className="anim-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                {auditLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
                    <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
                    <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A auditar Cloudflare R2 Storage...</p>
                  </div>
                ) : auditMetrics ? (
                  <>
                    {/* R2 Storage Stats */}
                    <div className="stats-grid">
                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--p))" }}>
                          <Shield size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Ficheiros em R2</div>
                          <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{auditMetrics.totalFiles}</div>
                        </div>
                      </div>

                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(200 80% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(200 80% 50%)" }}>
                          <Star size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Armazenamento Total</div>
                          <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{formatSize(auditMetrics.totalSize)}</div>
                        </div>
                      </div>

                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: auditMetrics.orphanCount > 0 ? "hsl(0 80% 60%/0.1)" : "hsl(145 60% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: auditMetrics.orphanCount > 0 ? "hsl(0 80% 60%)" : "hsl(145 60% 50%)" }}>
                          <Trash2 size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Ficheiros Órfãos</div>
                          <div style={{ fontSize: "1.75rem", fontWeight: 700, color: auditMetrics.orphanCount > 0 ? "hsl(0 80% 60%)" : "hsl(145 60% 50%)" }}>{auditMetrics.orphanCount}</div>
                        </div>
                      </div>

                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(45 90% 55%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(45 90% 55%)" }}>
                          <CheckCircle size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Espaço Recuperável</div>
                          <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{formatSize(auditMetrics.orphanSize)}</div>
                        </div>
                      </div>
                    </div>

                    {/* Action Cards */}
                    <div className="action-card-inner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.5rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem 2rem", borderRadius: "2rem" }}>
                      <div>
                        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>Limpeza e Manutenção</h3>
                        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem" }}>Ficheiros órfãos são imagens ou vídeos carregados por utilizadores que eliminaram o convite ou a conta.</p>
                      </div>
                      <div className="action-card-buttons" style={{ display: "flex", gap: "1rem" }}>
                        <button onClick={loadAuditData} className="btn btn-ghost" style={{ borderRadius: "999px" }}>
                          Auditar Novamente
                        </button>
                        <button 
                          onClick={() => setShowCleanConfirmation(true)} 
                          className="btn btn-primary hover-scale" 
                          style={{ borderRadius: "999px", color: "white" }}
                          disabled={auditMetrics.orphanCount === 0 || cleaning}
                        >
                          {cleaning ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />} Limpar {auditMetrics.orphanCount} Órfãos
                        </button>
                      </div>
                    </div>

                    {/* Orphan List Details */}
                    <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.02)" }}>
                      <div style={{ padding: "1.5rem 2rem", borderBottom: "1px solid hsl(var(--border))" }}>
                        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.15rem", fontWeight: 700 }}>Lista de Ficheiros Órfãos (Primeiros 100)</h3>
                      </div>
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid hsl(var(--border))", background: "hsl(var(--bg)/0.5)" }}>
                              <th style={{ padding: "1rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase" }}>Chave S3 (Ficheiro)</th>
                              <th style={{ padding: "1rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase" }}>Tamanho</th>
                              <th style={{ padding: "1rem 1.5rem", fontWeight: 600, color: "hsl(var(--fg2))", fontSize: "0.85rem", textTransform: "uppercase" }}>Última Modificação</th>
                            </tr>
                          </thead>
                          <tbody>
                            {orphans.length > 0 ? (
                              orphans.map((o) => (
                                <tr key={o.key} style={{ borderBottom: "1px solid hsl(var(--border)/0.5)" }}>
                                  <td className="responsive-key" style={{ padding: "1rem 1.5rem" }}>{o.key}</td>
                                  <td style={{ padding: "1rem 1.5rem", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>{formatSize(o.size)}</td>
                                  <td style={{ padding: "1rem 1.5rem", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>{new Date(o.lastModified).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={3} style={{ padding: "4rem 2rem", textAlign: "center", color: "hsl(var(--fg2))" }}>
                                  <CheckCircle size={32} style={{ color: "hsl(145 60% 50%)", marginBottom: "0.5rem" }} />
                                  <div style={{ fontWeight: 600 }}>Tudo Limpo!</div>
                                  <div>Não existem ficheiros órfãos no Cloudflare R2.</div>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: "center", padding: "3rem" }}>
                    <p style={{ color: "hsl(var(--fg2))" }}>Nenhum dado de auditoria disponível.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "templates" && (
              <div className="anim-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                {templatesLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
                    <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
                    <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A carregar configurações dos templates...</p>
                  </div>
                ) : tmplList.length > 0 ? (
                  <>
                    {/* Templates Stats */}
                    <div className="stats-grid">
                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--p))" }}>
                          <Palette size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Total de Templates</div>
                          <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{tmplList.length}</div>
                        </div>
                      </div>

                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(145 60% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(145 60% 50%)" }}>
                          <CheckCircle size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Templates Ativos</div>
                          <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(145 60% 50%)" }}>
                            {tmplList.filter(t => tmplMetadata[t.id]?.isActive !== false).length}
                          </div>
                        </div>
                      </div>

                      <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                        <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(45 90% 55%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(45 90% 55%)" }}>
                          <Star size={24} />
                        </div>
                        <div>
                          <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Mais Popular</div>
                          <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "hsl(var(--fg))", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap", maxWidth: 150 }}>
                            {(() => {
                              let maxCount = -1;
                              let maxTmpl = tmplList[0];
                              for (const t of tmplList) {
                                const count = tmplPopularity[t.id] || 0;
                                if (count > maxCount) {
                                  maxCount = count;
                                  maxTmpl = t;
                                }
                              }
                              return maxTmpl ? `${maxTmpl.name.split(' ')[0]} (${maxCount})` : "Nenhum";
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Templates Management Grid */}
                    <div className="templates-grid">
                      {tmplList.map((t) => {
                        const isCurrentlyActive = tmplMetadata[t.id]?.isActive !== false;
                        const isCurrentlyPremium = tmplMetadata[t.id]?.isPremium === true;
                        const usageCount = tmplPopularity[t.id] || 0;

                        return (
                          <div 
                            key={t.id} 
                            style={{ 
                              background: "hsl(var(--card))", 
                              border: `1px solid ${isCurrentlyPremium ? "hsl(45 90% 55%/0.4)" : "hsl(var(--border))"}`, 
                              borderRadius: "1.5rem", 
                              padding: "1.5rem",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              gap: "1.25rem",
                              position: "relative",
                              boxShadow: isCurrentlyPremium ? "0 4px 20px hsl(45 90% 55%/0.05)" : "none",
                              opacity: isCurrentlyActive ? 1 : 0.6
                            }}
                          >
                            {/* Premium indicator badge */}
                            {isCurrentlyPremium && (
                              <div style={{ position: "absolute", top: "1rem", right: "1rem", background: "hsl(45 90% 55%)", color: "white", padding: "0.25rem 0.5rem", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                <Star size={10} fill="white" /> PREMIUM
                              </div>
                            )}

                            <div>
                              <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "hsl(var(--fg))", marginBottom: "0.25rem" }}>
                                {t.name}
                              </div>
                              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
                                <span style={{ background: "hsl(var(--bg))", color: "hsl(var(--fg2))", padding: "0.25rem 0.6rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }}>
                                  {t.category}
                                </span>
                                <span style={{ background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", padding: "0.25rem 0.6rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }}>
                                  {usageCount} {usageCount === 1 ? "convite" : "convites"}
                                </span>
                              </div>

                              {/* Colors Preview Row */}
                              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", background: "hsl(var(--bg)/0.5)", padding: "0.75rem", borderRadius: "1rem", marginBottom: "1rem" }}>
                                <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginRight: "auto" }}>Paleta:</div>
                                <div style={{ width: "1.25rem", height: "1.25rem", borderRadius: "50%", background: t.colors.primary, border: "1px solid hsl(var(--border))" }} title="Primária" />
                                <div style={{ width: "1.25rem", height: "1.25rem", borderRadius: "50%", background: t.colors.secondary, border: "1px solid hsl(var(--border))" }} title="Secundária" />
                                <div style={{ width: "1.25rem", height: "1.25rem", borderRadius: "50%", background: t.colors.bg, border: "1px solid hsl(var(--border))" }} title="Fundo" />
                                <div style={{ width: "1.25rem", height: "1.25rem", borderRadius: "50%", background: t.colors.text, border: "1px solid hsl(var(--border))" }} title="Texto" />
                              </div>

                              {/* Fonts & Style Info */}
                              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                                <div>Heading font: <strong style={{ color: "hsl(var(--fg))" }}>{t.fonts.heading}</strong></div>
                                <div>Layout: <strong style={{ color: "hsl(var(--fg))" }}>{t.styles.layout}</strong></div>
                                <div>Decoração: <strong style={{ color: "hsl(var(--fg))" }}>{t.styles.photoShape} ({t.styles.borderStyle})</strong></div>
                              </div>
                            </div>

                            {/* Control Actions Switches */}
                            <div style={{ display: "flex", borderTop: "1px solid hsl(var(--border)/0.5)", paddingTop: "1rem", gap: "1rem", justifyContent: "space-between" }}>
                              <button 
                                onClick={() => handleToggleTemplate(t.id, "isActive", isCurrentlyActive)}
                                className={`btn ${isCurrentlyActive ? "btn-primary" : "btn-ghost"}`}
                                style={{ flex: 1, padding: "0.5rem", borderRadius: "0.75rem", fontSize: "0.8rem", color: isCurrentlyActive ? "white" : undefined }}
                              >
                                {isCurrentlyActive ? "Ativo" : "Desativado"}
                              </button>
                              <button 
                                onClick={() => handleToggleTemplate(t.id, "isPremium", isCurrentlyPremium)}
                                className="btn"
                                style={{ 
                                  flex: 1, 
                                  padding: "0.5rem", 
                                  borderRadius: "0.75rem", 
                                  fontSize: "0.8rem",
                                  border: isCurrentlyPremium ? "1px solid hsl(45 90% 55%)" : "1px solid hsl(var(--border))",
                                  background: isCurrentlyPremium ? "hsl(45 90% 55%/0.1)" : "transparent",
                                  color: isCurrentlyPremium ? "hsl(45 90% 55%)" : "hsl(var(--fg))"
                                }}
                              >
                                {isCurrentlyPremium ? "Premium ✨" : "Standard"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: "center", padding: "3rem" }}>
                    <p style={{ color: "hsl(var(--fg2))" }}>Nenhum dado de template disponível.</p>
                  </div>
                )}
              </div>
              </div>
            )}

            {activeTab === "payments" && (
              <div className="anim-up">
                {paymentsLoading ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
                    <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
                  </div>
                ) : (
                  <>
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

                    {/* Payments list */}
                    {payments.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "3rem", color: "hsl(var(--fg2))" }}>Sem pagamentos ainda.</div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                        {payments.map(p => (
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
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "config" && (
              <div className="anim-up">
                {configLoading ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
                    <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
                  </div>
                ) : (
                  <form onSubmit={handleSaveConfig} style={{ display: "flex", flexDirection: "column", gap: "2rem", maxWidth: 640 }}>
                    {configSaved && (
                      <div style={{ background: "hsl(145 60% 50%/0.1)", border: "1px solid hsl(145 60% 50%/0.3)", borderRadius: "1rem", padding: "0.75rem 1.25rem", fontSize: "0.875rem", color: "hsl(145 60% 40%)", fontWeight: 600 }}>
                        ✅ Configurações guardadas com sucesso!
                      </div>
                    )}

                    {/* Payment numbers */}
                    <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
                      <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Smartphone size={18} color="hsl(var(--p))" /> Números de Pagamento
                      </h3>
                      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Números que os casais usarão para enviar o pagamento. Deixe em branco para ocultar a opção.</p>
                      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                        {[
                          { key: "mpesa_number", label: "Número M-Pesa" },
                          { key: "emola_number", label: "Número e-Mola" },
                          { key: "mkesh_number", label: "Número mKesh" },
                          { key: "mpesa_name", label: "Nome do Titular (ex: Vitana RSVP)" },
                        ].map(field => (
                          <div key={field.key} className="field">
                            <label className="label">{field.label}</label>
                            <input type="text" className="input" value={configForm[field.key] || ""} onChange={e => setConfigForm(p => ({ ...p, [field.key]: e.target.value }))} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tier prices */}
                    <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
                      <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Zap size={18} color="hsl(var(--p))" /> Planos e Preços
                      </h3>
                      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Defina o número máximo de convidados e o preço em MZN para cada plano.</p>
                      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                        {[
                          { priceKey: "price_tier1", maxKey: "tier1_max_guests", label: "Plano Básico" },
                          { priceKey: "price_tier2", maxKey: "tier2_max_guests", label: "Plano Standard" },
                          { priceKey: "price_tier3", maxKey: null, label: "Plano Premium (ilimitado)" },
                        ].map(tier => (
                          <div key={tier.priceKey} style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1rem", display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap" }}>
                            <div style={{ flex: 1, minWidth: 140 }}>
                              <div style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.5rem" }}>{tier.label}</div>
                              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                                <div className="field" style={{ flex: 1, minWidth: 120, margin: 0 }}>
                                  <label className="label">Preço (MZN)</label>
                                  <input
                                    type="number" className="input" min="0" step="50"
                                    value={Math.round(parseInt(configForm[tier.priceKey] || "0") / 100)}
                                    onChange={e => setConfigForm(p => ({ ...p, [tier.priceKey]: String(parseInt(e.target.value) * 100 || 0) }))}
                                  />
                                </div>
                                {tier.maxKey && (
                                  <div className="field" style={{ flex: 1, minWidth: 100, margin: 0 }}>
                                    <label className="label">Máx. Convidados</label>
                                    <input
                                      type="number" className="input" min="1"
                                      value={configForm[tier.maxKey] || ""}
                                      onChange={e => setConfigForm(p => ({ ...p, [tier.maxKey!]: e.target.value }))}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Grace period */}
                    <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
                      <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Clock size={18} color="hsl(var(--p))" /> Período de Graça
                      </h3>
                      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Número de horas após a criação do convite durante as quais o convite é acessível gratuitamente (modo pré-visualização). Coloque 0 para desativar.</p>
                      <div className="field">
                        <label className="label">Horas de graça (0 = desativado)</label>
                        <input type="number" className="input" min="0" max="168" value={configForm.grace_period_hours || "24"} onChange={e => setConfigForm(p => ({ ...p, grace_period_hours: e.target.value }))} style={{ maxWidth: 200 }} />
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ color: "white", padding: "1rem 2rem", alignSelf: "flex-start", display: "flex", alignItems: "center", gap: "0.5rem" }} disabled={configSaving}>
                      {configSaving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
                      Guardar Configurações
                    </button>
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Add Admin Modal */}
      {showAddAdminModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="glass modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%" }}>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Novo Administrador</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
              Registe um novo administrador com privilégios de acesso total à plataforma.
            </p>

            {addAdminError && (
              <div style={{ background: "rgba(248,113,113,0.1)", color: "#F87171", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "0.75rem", padding: "0.75rem 1rem", fontSize: "0.85rem", marginBottom: "1.25rem", textAlign: "left", fontWeight: 500 }}>
                {addAdminError}
              </div>
            )}

            <form onSubmit={handleAddAdmin} style={{ display: "flex", flexDirection: "column", gap: "1.25rem", textAlign: "left" }}>
              <div className="field">
                <label className="label">Nome Completo</label>
                <input
                  type="text" required placeholder="Ex: Ben Chambule" className="input"
                  value={addAdminForm.name} onChange={e => setAddAdminForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="label">Telemóvel</label>
                <input
                  type="tel" required placeholder="84 221 7064" className="input"
                  value={addAdminForm.phone} onChange={e => setAddAdminForm(p => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="label">Palavra-passe</label>
                <input
                  type="password" required placeholder="••••••••" className="input"
                  value={addAdminForm.password} onChange={e => setAddAdminForm(p => ({ ...p, password: e.target.value }))}
                />
              </div>

              <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                <button
                  type="button" className="btn btn-ghost" style={{ flex: 1 }}
                  onClick={() => { setShowAddAdminModal(false); setAddAdminError(null); setAddAdminForm({ name: "", phone: "", password: "" }); }}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, color: "white" }} disabled={addAdminLoading}>
                  {addAdminLoading ? <Loader2 size={16} className="spin" /> : "Registar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User confirmation Modal */}
      {confirmDelete && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
              <Trash2 size={24} color="hsl(0 80% 60%)" />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              Eliminar Utilizador e Dados?
            </h3>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6, fontSize: "0.95rem" }}>
              Esta ação é **permanente e irreversível**. O utilizador será eliminado, juntamente com todos os seus **convites, convidados, mensagens** e todos os **ficheiros de multimédia (fotos, música, vídeos) guardados no Cloudflare R2**.
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmDelete(null)}>
                Cancelar
              </button>
              <button
                style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white" }}
                onClick={() => handleDeleteUser(confirmDelete)}>
                Eliminar Permanente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Orphans confirmation Modal */}
      {showCleanConfirmation && auditMetrics && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
              <Trash2 size={24} color="hsl(0 80% 60%)" />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              Limpar {auditMetrics.orphanCount} Ficheiros Órfãos?
            </h3>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6, fontSize: "0.95rem" }}>
              Esta ação irá eliminar permanentemente os ficheiros selecionados da sua bucket de armazenamento **Cloudflare R2**. O espaço correspondente de **{formatSize(auditMetrics.orphanSize)}** será imediatamente libertado. Esta ação não pode ser revertida.
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowCleanConfirmation(false)}>
                Cancelar
              </button>
              <button
                style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white" }}
                onClick={handleCleanup}>
                Confirmar Limpeza
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
