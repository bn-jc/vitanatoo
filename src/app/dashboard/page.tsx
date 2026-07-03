"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart, Plus, LogOut, Trash2,
  ChevronRight, Palette, Search, User, Shield, Loader2
} from "lucide-react";
import {
  getInvitations, deleteInvitation,
  getGuests, type Invitation, type Guest
} from "@/lib/invitations";
import { getCurrentUser, logoutUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationCard from "@/components/dashboard/InvitationCard";
import EmptyInvitationsState from "@/components/dashboard/EmptyInvitationsState";
import QuickCreateModal from "@/components/dashboard/QuickCreateModal";

export default function DashboardHome() {
  const router = useRouter();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [allGuests, setAllGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [filterLoading, setFilterLoading] = useState(false);
  const [supportConfig, setSupportConfig] = useState({ support_email: "suporte@vitana.co.mz", support_msisdn: "" });

  const handleFilterChange = (newFilter: "ALL" | "PUBLISHED" | "DRAFT") => {
    if (newFilter === statusFilter) {
      setFilterLoading(true);
      setStatusFilter("ALL");
      setTimeout(() => setFilterLoading(false), 200);
      return;
    }
    setFilterLoading(true);
    setStatusFilter(newFilter);
    setTimeout(() => setFilterLoading(false), 200);
  };

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      if (user.role === "ADMIN" || user.role === "ACCOUNTING") {
        router.push("/dashboard/admin");
        return;
      }
      setCurrentUser(user);
      
      fetch("/api/config").then(res => res.json()).then(data => {
        if (data) setSupportConfig({ support_email: data.support_email, support_msisdn: data.support_msisdn });
      }).catch(console.error);

      const invs = await getInvitations();
      setInvitations(invs);
      
      const guestsPromises = invs.map(i => getGuests(i.id));
      const guestsResults = await Promise.all(guestsPromises);
      setAllGuests(guestsResults.flat());
      
      setLoading(false);
    }
    load();
  }, [router]);

  const filtered = invitations
    .filter(inv => {
      if (statusFilter === "PUBLISHED") return inv.status === "PUBLISHED";
      if (statusFilter === "DRAFT") return inv.status === "DRAFT";
      return true;
    })
    .filter(inv =>
      inv.title.toLowerCase().includes(search.toLowerCase()) ||
      inv.brideName.toLowerCase().includes(search.toLowerCase()) ||
      inv.groomName.toLowerCase().includes(search.toLowerCase())
    );

  const handleDelete = async (id: string) => {
    await deleteInvitation(id);
    const invs = await getInvitations();
    setInvitations(invs);
    setConfirmDelete(null);
  };

  const logout = async () => { 
    await logoutUser();
    router.push("/login"); 
  };

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <Link href="/" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
            <ThemeToggle />
            <Link href="/templates" className="icon-btn" title="Templates" aria-label="Templates">
              <Palette size={18} />
            </Link>
            {currentUser?.role === "ADMIN" && (
              <Link href="/dashboard/admin" className="icon-btn" title="Admin" aria-label="Admin" style={{ color: "hsl(var(--p))" }}>
                <Shield size={18} />
              </Link>
            )}
            <Link href="/dashboard/profile" className="icon-btn" title="Perfil" aria-label="Perfil">
              <User size={18} />
            </Link>
            <button className="icon-btn danger" onClick={logout} title="Sair" aria-label="Terminar sessão">
              <LogOut size={18} />
            </button>
            {/* Desktop CTA */}
            <Link href="/onboarding" className="btn btn-primary hide-mobile" style={{ color: "white", marginLeft: "0.5rem", padding: "0.55rem 1.25rem", fontSize: "0.875rem" }}>
              <Plus size={16} /> Novo Convite
            </Link>
          </div>
        </div>
      </header>

      <main className="dash-main">
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", gap: "1.5rem" }}>
            <div className="brand-icon spin" style={{ width: "4rem", height: "4rem" }}>
              <Heart fill="white" color="white" size={24} />
            </div>
            <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A carregar os seus convites...</p>
          </div>
        ) : (
          <>
            {/* Page title row */}
            <div className="dashboard-title-row">
              <div>
                <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(1.6rem, 4vw, 2rem)", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                  Os Seus Convites
                </h1>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", margin: "0.25rem 0 0 0" }}>
                  Gerencie e acompanhe os seus convites de casamento.
                </p>
              </div>
              {/* Desktop-only CTA in title row (hidden on mobile — use FAB instead) */}
              <div style={{ display: "flex", gap: "0.75rem", flexShrink: 0 }}>
                <Link href="/onboarding" className="btn btn-primary hide-mobile" style={{ color: "white", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                  Novo Convite <ChevronRight size={18} />
                </Link>
              </div>
            </div>

            {/* Stats row — visible from the 1st invitation */}
            {invitations.length >= 1 && (
              <div className="dashboard-stats-grid">
                {[
                  { label: "Total", value: invitations.length, color: "hsl(var(--fg))", filter: "ALL" as const },
                  { label: "Publicados", value: invitations.filter(i => i.status === "PUBLISHED").length, color: "hsl(145 60% 50%)", filter: "PUBLISHED" as const },
                  { label: "Rascunhos", value: invitations.filter(i => i.status === "DRAFT").length, color: "hsl(45 90% 55%)", filter: "DRAFT" as const },
                  { label: "Convidados", value: allGuests.reduce((a, g) => a + g.count, 0), color: "hsl(var(--p))", filter: null },
                ].map((s, idx) => {
                  const isActive = statusFilter === s.filter;
                  return s.filter ? (
                    <div
                      key={idx}
                      onClick={() => handleFilterChange(s.filter as any)}
                      role="button"
                      aria-pressed={isActive}
                      tabIndex={0}
                      onKeyDown={e => e.key === "Enter" && handleFilterChange(s.filter as any)}
                      className="stat-card hover-scale"
                      style={{
                        cursor: "pointer",
                        border: isActive ? `1.5px solid ${s.color}` : undefined,
                        boxShadow: isActive ? `0 0 0 4px ${s.color}15` : undefined,
                        position: "relative",
                        transition: "all 0.2s",
                      }}
                    >
                      <div className="stat-label">{s.label}</div>
                      <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                      {isActive && (
                        <div style={{ position: "absolute", top: "0.5rem", right: "0.5rem", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.05em", color: s.color, textTransform: "uppercase", background: `${s.color}15`, padding: "0.1rem 0.35rem", borderRadius: "999px" }}>
                          Ativo
                        </div>
                      )}
                    </div>
                  ) : (
                    <div key={idx} className="stat-card">
                      <div className="stat-label">{s.label}</div>
                      <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Search bar */}
            {invitations.length >= 1 && (
              <div style={{ marginBottom: "1.5rem", display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <Search size={16} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))", pointerEvents: "none" }} />
                  <input
                    type="text"
                    placeholder="Pesquisar convites..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.75rem 1rem 0.75rem 2.75rem",
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "999px",
                      color: "hsl(var(--fg))",
                      fontFamily: "var(--font)",
                      fontSize: "0.95rem",
                      outline: "none",
                      minHeight: "44px",
                    }}
                  />
                </div>
                {statusFilter !== "ALL" && (
                  <button
                    onClick={() => setStatusFilter("ALL")}
                    className="btn btn-ghost"
                    style={{ padding: "0.5rem 1rem", fontSize: "0.82rem", fontWeight: 700, flexShrink: 0, whiteSpace: "nowrap" }}
                    title="Limpar filtro"
                  >
                    Limpar
                  </button>
                )}
              </div>
            )}

            {/* Invitation grid */}
            {filterLoading ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "20vh", gap: "1rem" }}>
                <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={32} />
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem", fontWeight: 500 }}>A filtrar...</p>
              </div>
            ) : filtered.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: "1rem" }}>
                {filtered.map(inv => (
                  <InvitationCard
                    key={inv.id}
                    inv={inv}
                    guests={allGuests.filter(g => g.invitationId === inv.id)}
                    onDelete={() => setConfirmDelete(inv.id)}
                    supportConfig={supportConfig}
                  />
                ))}
              </div>
            ) : (
              <EmptyInvitationsState hasInvitations={invitations.length > 0} />
            )}
          </>
        )}
      </main>

      {/* Mobile FAB — New Invitation */}
      {!loading && (
        <Link href="/onboarding" className="fab" aria-label="Criar novo convite">
          <Plus size={24} color="white" />
        </Link>
      )}

      {/* Delete confirm dialog */}
      {confirmDelete && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2rem", maxWidth: 400, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
              <Trash2 size={24} color="hsl(0 80% 60%)" />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              Eliminar convite?
            </h3>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
              Esta ação é irreversível. O convite e todos os convidados serão eliminados permanentemente.
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmDelete(null)}>
                Cancelar
              </button>
              <button
                className="btn"
                style={{ flex: 1, background: "hsl(0 80% 55%)", color: "white", border: "none" }}
                onClick={() => handleDelete(confirmDelete)}>
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Create Modal */}
      <QuickCreateModal
        show={showQuickCreate}
        onClose={() => setShowQuickCreate(false)}
      />
    </div>
  );
}
