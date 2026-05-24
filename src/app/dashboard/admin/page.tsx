"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Users, Calendar, CheckCircle, LogOut, ShieldAlert, Palette, CreditCard, Settings } from "lucide-react";

import { UsersTab } from "@/components/admin/tabs/UsersTab";
import { R2AuditTab } from "@/components/admin/tabs/R2AuditTab";
import { TemplatesTab } from "@/components/admin/tabs/TemplatesTab";
import { PaymentsTab } from "@/components/admin/tabs/PaymentsTab";
import { ConfigTab } from "@/components/admin/tabs/ConfigTab";
import { GuestsTab } from "@/components/admin/tabs/GuestsTab";

interface ClientUser {
  id: string;
  name: string;
  phone: string;
  role: string;
}

interface AdminStats {
  totalUsers: number;
  totalInvitations: number;
  totalGuests: number;
  confirmedGuests: number;
  totalSpaceUsed: number;
  pendingPaymentsCount: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState<"users" | "r2" | "templates" | "payments" | "config" | "guests">("users");

  useEffect(() => {
    async function loadData() {
      try {
        // 1. Get current user
        const profileRes = await fetch("/api/auth/me");
        if (!profileRes.ok) throw new Error("Not logged in");
        const profileData = await profileRes.json();
        
        if (profileData.user.role !== "ADMIN" && profileData.user.role !== "ACCOUNTING") {
          router.push("/dashboard");
          return;
        }
        
        setCurrentUser(profileData.user);

        if (profileData.user.role === "ACCOUNTING") {
          setActiveTab("payments");
        }

        // 2. Load global stats
        const res = await fetch("/api/admin/users");
        if (res.ok) {
          const data = await res.json();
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

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const updatePaymentsCount = (count: number) => {
    setStats(prev => prev ? { ...prev, pendingPaymentsCount: count } : null);
  };

  const updateTotalUsers = (count: number) => {
    setStats(prev => prev ? { ...prev, totalUsers: count } : null);
  };

  if (!loading && (!currentUser || (currentUser.role !== "ADMIN" && currentUser.role !== "ACCOUNTING"))) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="dash-container">
      {/* Sidebar / Header */}
      <header className="dash-header glass" style={{ borderBottom: "1px solid hsl(var(--border))", padding: "1rem 2rem", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }} onClick={() => router.push("/dashboard")}>
            <div className="brand-icon" style={{ width: "2.25rem", height: "2.25rem" }}>
              <Heart fill="white" color="white" size={14} />
            </div>
            <span style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Vitana<span style={{ color: "hsl(var(--p))" }}>Admin</span>
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div className="hide-mobile" style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{currentUser?.name}</div>
              <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.25rem", justifyContent: "flex-end" }}>
                <span style={{ display: "inline-block", width: 6, height: 6, background: "hsl(145 60% 50%)", borderRadius: "50%" }}></span>
                Online
              </div>
            </div>
            <button onClick={handleLogout} className="btn btn-ghost" style={{ padding: "0.5rem", borderRadius: "50%", color: "hsl(var(--fg2))" }} title="Terminar sessão">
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
                <div onClick={currentUser?.role === "ADMIN" ? () => setActiveTab("users") : undefined} className="stat-card" style={{ cursor: currentUser?.role === "ADMIN" ? "pointer" : "default", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem", transition: "transform 0.2s" }} onMouseEnter={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1.02)" : undefined} onMouseLeave={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1)" : undefined}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--p))" }}>
                    <Users size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Total Utilizadores</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.totalUsers}</div>
                  </div>
                </div>

                <div onClick={currentUser?.role === "ADMIN" ? () => setActiveTab("users") : undefined} className="stat-card" style={{ cursor: currentUser?.role === "ADMIN" ? "pointer" : "default", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem", transition: "transform 0.2s" }} onMouseEnter={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1.02)" : undefined} onMouseLeave={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1)" : undefined}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(145 60% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(145 60% 50%)" }}>
                    <Calendar size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Total Convites</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.totalInvitations}</div>
                  </div>
                </div>

                <div onClick={currentUser?.role === "ADMIN" ? () => setActiveTab("guests") : undefined} className="stat-card" style={{ cursor: currentUser?.role === "ADMIN" ? "pointer" : "default", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem", transition: "transform 0.2s" }} onMouseEnter={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1.02)" : undefined} onMouseLeave={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1)" : undefined}>
                  <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(280 80% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(280 80% 50%)" }}>
                    <Heart size={24} />
                  </div>
                  <div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Convidados RSVP</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{stats.totalGuests}</div>
                  </div>
                </div>

                <div onClick={currentUser?.role === "ADMIN" ? () => setActiveTab("guests") : undefined} className="stat-card" style={{ cursor: currentUser?.role === "ADMIN" ? "pointer" : "default", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem", transition: "transform 0.2s" }} onMouseEnter={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1.02)" : undefined} onMouseLeave={e => currentUser?.role === "ADMIN" ? e.currentTarget.style.transform = "scale(1)" : undefined}>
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
              {currentUser?.role === "ADMIN" && (
                <>
                  <button onClick={() => setActiveTab("users")} className={`btn ${activeTab === "users" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "users" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Users size={16} /> Utilizadores
                  </button>
                  <button onClick={() => setActiveTab("r2")} className={`btn ${activeTab === "r2" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "r2" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <ShieldAlert size={16} /> Auditoria R2
                  </button>
                  <button onClick={() => setActiveTab("templates")} className={`btn ${activeTab === "templates" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "templates" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Palette size={16} /> Templates
                  </button>
                </>
              )}
              <button onClick={() => setActiveTab("payments")} className={`btn ${activeTab === "payments" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "payments" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <CreditCard size={16} /> Pagamentos
                {stats && stats.pendingPaymentsCount > 0 && (
                  <span style={{ background: "hsl(45 90% 55%)", color: "white", borderRadius: "999px", padding: "0.1rem 0.4rem", fontSize: "0.65rem", fontWeight: 800 }}>
                    {stats.pendingPaymentsCount}
                  </span>
                )}
              </button>
              {(currentUser?.role === "ADMIN" || currentUser?.role === "ACCOUNTING") && (
                <button onClick={() => setActiveTab("config")} className={`btn ${activeTab === "config" ? "btn-primary" : "btn-ghost"}`} style={{ color: activeTab === "config" ? "white" : undefined, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Settings size={16} /> Configurações
                </button>
              )}
            </div>

            {/* Tab Content Rendering */}
            {activeTab === "users" && currentUser?.role === "ADMIN" && <UsersTab onTotalUsersChange={updateTotalUsers} />}
            {activeTab === "guests" && currentUser?.role === "ADMIN" && <GuestsTab />}
            {activeTab === "r2" && currentUser?.role === "ADMIN" && <R2AuditTab />}
            {activeTab === "templates" && currentUser?.role === "ADMIN" && <TemplatesTab />}
            {activeTab === "payments" && <PaymentsTab onPaymentsCountChange={updatePaymentsCount} />}
            {activeTab === "config" && (currentUser?.role === "ADMIN" || currentUser?.role === "ACCOUNTING") && <ConfigTab />}

          </>
        )}
      </main>
    </div>
  );
}
