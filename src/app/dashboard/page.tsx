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
import RecycleBinModal from "@/components/dashboard/RecycleBinModal";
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
  const [showRecycleBin, setShowRecycleBin] = useState(false);

  const handleFilterChange = (newFilter: "ALL" | "PUBLISHED" | "DRAFT") => {
    setFilterLoading(true);
    setStatusFilter(newFilter);
    setTimeout(() => {
      setFilterLoading(false);
    }, 300);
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
      
      // Load all guests for stats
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
      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 768px) {
          .dashboard-stats-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
          }
          .dashboard-stats-grid > div {
            padding: 0.85rem !important;
          }
          .dashboard-title-row {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 1.25rem !important;
          }
          .dashboard-actions-row {
            display: flex !important;
            gap: 0.75rem !important;
            width: 100% !important;
          }
          .dashboard-actions-row .btn {
            flex: 1 !important;
            justify-content: center !important;
          }
          .modal-container {
            padding: 1.5rem !important;
            border-radius: 1.5rem !important;
          }
          .invitation-card-body {
            padding: 1rem !important;
          }
          .search-container {
            max-width: 100% !important;
          }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <Link href="/" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <Link href="/templates" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
              <Palette size={15} /> <span className="hide-mobile">Templates</span>
            </Link>
            {currentUser?.role === "ADMIN" && (
              <Link href="/dashboard/admin" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "hsl(var(--p))" }}>
                <Shield size={15} /> <span className="hide-mobile">Admin</span>
              </Link>
            )}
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
            <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A carregar os seus convites...</p>
          </div>
        ) : (
          <>
            {/* Page title row */}
            <div className="dashboard-title-row" style={{ display: "flex", alignItems: "flex-start", justifyContent: "flex-end", marginBottom: "2.5rem", gap: "1rem", flexWrap: "wrap" }}>
              <div className="dashboard-actions-row" style={{ display: "flex", gap: "0.75rem" }}>
                <button onClick={() => setShowRecycleBin(true)} className="btn btn-ghost" style={{ border: "1px solid hsl(var(--border))", color: "hsl(var(--fg))", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                  <Trash2 size={16} /> Lixeira
                </button>
                <Link href="/onboarding" className="btn btn-primary" style={{ color: "white", flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                  Novo Convite <ChevronRight size={18} />
                </Link>
              </div>
            </div>

            {/* Stats row */}
            {invitations.length > 0 && (
              <div className="dashboard-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px,1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
                {[
                  { label: "Total de Convites", value: invitations.length, color: "hsl(var(--fg))", filter: "ALL" },
                  { label: "Publicados", value: invitations.filter(i => i.status === "PUBLISHED").length, color: "hsl(145 60% 50%)", filter: "PUBLISHED" },
                  { label: "Rascunhos", value: invitations.filter(i => i.status === "DRAFT").length, color: "hsl(45 90% 55%)", filter: "DRAFT" },
                  { label: "Total Convidados", value: allGuests.reduce((a, g) => a + g.count, 0), color: "hsl(var(--fg))", filter: null }
                ].map((s, idx) => {
                  const isActive = statusFilter === s.filter;
                  return s.filter ? (
                    <div 
                      key={idx}
                      onClick={() => handleFilterChange(s.filter as any)}
                      style={{ 
                        cursor: "pointer", 
                        border: isActive ? `1.5px solid ${s.color}` : undefined,
                        boxShadow: isActive ? `0 0 15px ${s.color}/0.15` : undefined
                      }}
                      className="stat-card hover-scale"
                    >
                      <div className="stat-label">{s.label}</div>
                      <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                    </div>
                  ) : (
                    <div 
                      key={idx}
                      className="stat-card"
                    >
                      <div className="stat-label">{s.label}</div>
                      <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Search and Active filters row */}
            {invitations.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "2rem" }}>
                <div className="search-container" style={{ position: "relative", maxWidth: 400, width: "100%" }}>
                  <Search size={16} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} />
                  <input
                    type="text" placeholder="Pesquisar convites..."
                    value={search} onChange={e => setSearch(e.target.value)}
                    style={{ width: "100%", padding: "0.75rem 1rem 0.75rem 2.75rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "999px", color: "hsl(var(--fg))", fontFamily: "var(--font)", fontSize: "0.95rem", outline: "none" }}
                  />
                </div>

                {statusFilter !== "ALL" && (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", padding: "0.4rem 0.8rem", borderRadius: "999px" }}>
                    <span style={{ color: "hsl(var(--fg2))", fontWeight: 500 }}>Filtro ativo:</span>
                    <span className={`badge ${statusFilter === "PUBLISHED" ? "badge-confirmed" : "badge-pending"}`} style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.15rem 0.5rem", fontSize: "0.75rem", fontWeight: 600 }}>
                      {statusFilter === "PUBLISHED" ? "Publicados" : "Rascunhos"}
                    </span>
                    <button 
                      onClick={() => setStatusFilter("ALL")} 
                      style={{ background: "none", border: "none", color: "hsl(var(--p))", cursor: "pointer", fontSize: "0.78rem", fontWeight: 700, padding: "0 0.25rem", borderLeft: "1px solid hsl(var(--border))", marginLeft: "0.25rem" }}
                    >
                      Limpar
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Invitation grid */}
            {filterLoading ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "20vh", gap: "1rem", marginTop: "2rem" }}>
                <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={32} />
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem", fontWeight: 500 }}>A filtrar convites...</p>
              </div>
            ) : filtered.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))", gap: "1.5rem" }}>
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

      {/* Delete confirm dialog */}
      {confirmDelete && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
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
                style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white", transition: "opacity 0.2s" }}
                onClick={() => handleDelete(confirmDelete)}>
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recycle Bin Modal */}
      <RecycleBinModal
        show={showRecycleBin}
        onClose={() => setShowRecycleBin(false)}
        onRefreshRequired={async () => {
          const invs = await getInvitations();
          setInvitations(invs);
        }}
      />

      {/* Quick Create Modal */}
      <QuickCreateModal
        show={showQuickCreate}
        onClose={() => setShowQuickCreate(false)}
      />
    </div>
  );
}
