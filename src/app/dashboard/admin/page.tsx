"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart, Users, Calendar, ArrowLeft, Shield, Trash2, Search,
  CheckCircle, ShieldAlert, Award, Star, Loader2, LogOut, Palette, User, Plus
} from "lucide-react";
import { getCurrentUser, logoutUser, type User as ClientUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";

interface UserWithCount {
  id: string;
  phone: string;
  name: string | null;
  role: string;
  createdAt: string;
  _count: {
    invitations: number;
  };
}

interface AdminStats {
  totalUsers: number;
  totalInvitations: number;
  totalGuests: number;
  confirmedGuests: number;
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

  // R2 Storage Audit states
  const [activeTab, setActiveTab] = useState<"users" | "r2">("users");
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
        @media (max-width: 768px) {
          .desktop-only { display: none !important; }
          .mobile-only { display: block !important; }
          .search-bar-container { flex-direction: column !important; align-items: stretch !important; width: 100% !important; }
          .search-input-wrapper { width: 100% !important; }
          .add-admin-btn { width: 100% !important; justify-content: center !important; }
          .stats-summary { width: 100% !important; text-align: left !important; margin-top: 0.5rem; }
          .modal-container { padding: 1.5rem !important; border-radius: 1.5rem !important; }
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
            <div style={{ display: "flex", gap: "1rem", borderBottom: "1px solid hsl(var(--border))", paddingBottom: "1rem", marginBottom: "2rem", marginTop: "2rem" }}>
              <button 
                onClick={() => setActiveTab("users")} 
                className={`btn ${activeTab === "users" ? "btn-primary" : "btn-ghost"}`} 
                style={{ color: activeTab === "users" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <Users size={16} /> Gestão de Utilizadores
              </button>
              <button 
                onClick={() => { setActiveTab("r2"); loadAuditData(); }} 
                className={`btn ${activeTab === "r2" ? "btn-primary" : "btn-ghost"}`} 
                style={{ color: activeTab === "r2" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <ShieldAlert size={16} /> Auditoria R2 Storage
              </button>
            </div>

            {activeTab === "users" ? (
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
                    
                    return (
                      <div key={u.id} style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.25rem", boxShadow: "0 4px 20px rgba(0,0,0,0.01)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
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
                          
                          <div>
                            {u.role === "ADMIN" ? (
                              <span className="badge badge-pending" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.2rem 0.6rem", fontSize: "0.75rem" }}>
                                <Shield size={10} /> ADMIN
                              </span>
                            ) : (
                              <span className="badge badge-draft" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.2rem 0.6rem", fontSize: "0.75rem", background: "hsl(var(--fg2)/0.1)", color: "hsl(var(--fg2))" }}>
                                <User size={10} /> USER
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", borderTop: "1px solid hsl(var(--border)/0.5)", borderBottom: "1px solid hsl(var(--border)/0.5)", padding: "0.75rem 0", marginBottom: "1rem", fontSize: "0.85rem" }}>
                          <div>
                            <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", marginBottom: "0.15rem" }}>Telemóvel</div>
                            <div style={{ fontWeight: 500, color: "hsl(var(--fg))" }}>{u.phone}</div>
                          </div>
                          <div>
                            <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", marginBottom: "0.15rem" }}>Convites</div>
                            <div style={{ fontWeight: 700, color: "hsl(var(--p))" }}>{u._count.invitations}</div>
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
                                  padding: "0.5rem 1rem",
                                  borderRadius: "999px",
                                  fontSize: "0.8rem",
                                  fontWeight: 600,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.25rem",
                                  transition: "background 0.2s"
                                }}
                              >
                                <Trash2 size={12} /> Eliminar
                              </button>
                            )}
                          </div>
                        </div>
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
            ) : (
              <div className="anim-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                {auditLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
                    <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
                    <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A auditar Cloudflare R2 Storage...</p>
                  </div>
                ) : auditMetrics ? (
                  <>
                    {/* R2 Storage Stats */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem 2rem", borderRadius: "2rem" }}>
                      <div>
                        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>Limpeza e Manutenção</h3>
                        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem" }}>Ficheiros órfãos são imagens ou vídeos carregados por utilizadores que eliminaram o convite ou a conta.</p>
                      </div>
                      <div style={{ display: "flex", gap: "1rem" }}>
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
                                  <td style={{ padding: "1rem 1.5rem", fontFamily: "monospace", fontSize: "0.85rem", color: "hsl(var(--fg))" }}>{o.key}</td>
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
