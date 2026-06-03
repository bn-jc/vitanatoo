"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart, Plus, LogOut, ExternalLink, Trash2, Calendar,
  Users, ChevronRight, Palette, Search, LayoutGrid, User, Shield, Loader2, Zap, Clock, RotateCcw
} from "lucide-react";
import {
  getInvitations, deleteInvitation,
  getGuests, createInvitation, type Invitation,
  Guest
} from "@/lib/invitations";
import { getCurrentUser, logoutUser } from "@/lib/users";
import { getTemplate } from "@/lib/templates";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function DashboardHome() {
  const router = useRouter();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [allGuests, setAllGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [quickForm, setQuickForm] = useState({ bride: "", groom: "", date: "" });
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [filterLoading, setFilterLoading] = useState(false);
  const [supportConfig, setSupportConfig] = useState({ support_email: "suporte@vitana.co.mz", support_msisdn: "" });
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [deletedItems, setDeletedItems] = useState<any[]>([]);
  const [loadingBin, setLoadingBin] = useState(false);

  const fetchRecycleBin = async () => {
    setLoadingBin(true);
    try {
      const res = await fetch("/api/recycle-bin");
      if (res.ok) {
        const data = await res.json();
        setDeletedItems(data);
      }
    } catch (err) {
      console.error("Error fetching recycle bin:", err);
    } finally {
      setLoadingBin(false);
    }
  };

  useEffect(() => {
    if (showRecycleBin) {
      fetchRecycleBin();
    }
  }, [showRecycleBin]);

  const handleRestore = async (id: string) => {
    try {
      const res = await fetch("/api/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "restore" })
      });
      if (res.ok) {
        alert("Restaurado com sucesso!");
        fetchRecycleBin();
        // Refresh invitations list
        const invs = await getInvitations();
        setInvitations(invs);
      } else {
        const err = await res.json();
        alert(err.error || "Erro ao restaurar");
      }
    } catch (e) {
      alert("Erro ao ligar ao servidor");
    }
  };

  const handlePurge = async (id: string) => {
    if (!confirm("Tem a certeza que deseja eliminar permanentemente este item? Esta acção é irreversível.")) {
      return;
    }
    try {
      const res = await fetch("/api/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "purge" })
      });
      if (res.ok) {
        alert("Eliminado permanentemente!");
        fetchRecycleBin();
      } else {
        const err = await res.json();
        alert(err.error || "Erro ao eliminar");
      }
    } catch (e) {
      alert("Erro ao ligar ao servidor");
    }
  };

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

  const validateName = (name: string, isRequired = false) => {
    if (isRequired && !name.trim()) return "Este campo é obrigatório.";
    if (name && name.trim().length < 2) return "O nome deve ter no mínimo 2 caracteres.";
    return null;
  };

  const validateDate = (dateStr: string) => {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxAdvance = new Date(today);
    maxAdvance.setDate(maxAdvance.getDate() + 90);
    maxAdvance.setHours(23, 59, 59, 999);
    
    const eventDate = new Date(dateStr);
    if (eventDate < today) {
      return "A data do evento não pode ser no passado.";
    }
    if (eventDate > maxAdvance) {
      return "A data do evento não pode ser superior a 90 dias de antecedência a partir de hoje.";
    }
    return null;
  };

  const brideError = quickForm.bride ? validateName(quickForm.bride, true) : null;
  const groomError = quickForm.groom ? validateName(quickForm.groom, true) : null;
  const dateError = quickForm.date ? validateDate(quickForm.date) : null;

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const bErr = validateName(quickForm.bride, true);
    const gErr = validateName(quickForm.groom, true);
    const dErr = validateDate(quickForm.date);
    
    if (bErr || gErr || dErr) {
      alert(`Erros no formulário:\n${[bErr, gErr, dErr].filter(Boolean).map(x => `- ${x}`).join("\n")}`);
      return;
    }
    
    try {
      const inv = await createInvitation({
        title: `Casamento de ${quickForm.bride} & ${quickForm.groom}`,
        brideName: quickForm.bride,
        groomName: quickForm.groom,
        eventDate: quickForm.date || undefined,
        templateId: "onyx",
        status: 'DRAFT'
      });
      if (inv) router.push(`/dashboard/${inv.id}?created=true`);
    } catch (err: any) {
      alert(err.message || "Erro ao criar convite");
    }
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
              <EmptyState hasInvitations={invitations.length > 0} />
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
      {showRecycleBin && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 600, width: "100%", maxHeight: "85vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700 }}>♻️ Lixeira</h3>
              <button type="button" onClick={() => setShowRecycleBin(false)} className="btn btn-ghost" style={{ padding: "0.5rem" }}><Plus size={20} style={{ transform: "rotate(45deg)" }} /></button>
            </div>
            
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginBottom: "1.5rem", lineHeight: 1.5 }}>
              Os itens eliminados são guardados aqui temporariamente. Pode restaurá-los com um clique ou eliminá-los permanentemente.
            </p>

            <div style={{ flex: 1, overflowY: "auto", minHeight: "250px", marginBottom: "1.5rem", paddingRight: "0.25rem" }}>
              {loadingBin ? (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "200px" }}>
                  <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={32} />
                </div>
              ) : deletedItems.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "200px", color: "hsl(var(--fg2))" }}>
                  <Trash2 size={40} style={{ opacity: 0.3, marginBottom: "1rem" }} />
                  <p style={{ fontWeight: 600 }}>A lixeira está vazia</p>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  {deletedItems.map((item) => (
                    <div key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", borderRadius: "1rem" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "999px", background: "hsl(var(--p)/15)", color: "hsl(var(--p))", textTransform: "uppercase" }}>
                            {item.type === "INVITATION" ? "Convite" : item.type === "GUEST" ? "Convidado" : item.type === "TABLE" ? "Mesa" : item.type === "MESSAGE" ? "Felicitação" : item.type}
                          </span>
                          <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                            {new Date(item.deletedAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <h4 style={{ fontWeight: 700, fontSize: "0.95rem" }}>{item.name}</h4>
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button 
                          onClick={() => handleRestore(item.id)}
                          className="btn btn-ghost" 
                          style={{ color: "hsl(145 60% 40%)", border: "1px solid hsl(145 60% 50%/0.2)", padding: "0.4rem 0.8rem", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.25rem" }}
                          title="Restaurar"
                        >
                          <RotateCcw size={12} /> Restaurar
                        </button>
                        <button 
                          onClick={() => handlePurge(item.id)}
                          className="btn btn-ghost" 
                          style={{ color: "hsl(var(--error))", border: "1px solid hsl(var(--error)/0.2)", padding: "0.4rem 0.8rem", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.25rem" }}
                          title="Eliminar permanentemente"
                        >
                          <Trash2 size={12} /> Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button className="btn btn-primary" style={{ padding: "0.75rem 2rem", color: "white" }} onClick={() => setShowRecycleBin(false)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Create Modal */}
      {showQuickCreate && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <form onSubmit={handleQuickCreate} className="auth-card modal-container" style={{ maxWidth: 420, width: "100%", padding: "2.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700 }}>Início Rápido 💍</h3>
              <button type="button" onClick={() => setShowQuickCreate(false)} className="btn btn-ghost" style={{ padding: "0.5rem" }}><Plus size={20} style={{ transform: "rotate(45deg)" }} /></button>
            </div>
            <div style={{ display: "grid", gap: "1.25rem", marginBottom: "2rem" }}>
              <div className="field">
                <label className="label">Nome da Noiva</label>
                <input type="text" className="input" placeholder="Ex: Maria" value={quickForm.bride} onChange={e => setQuickForm(p => ({ ...p, bride: e.target.value }))} required />
                {brideError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideError}</div>}
              </div>
              <div className="field">
                <label className="label">Nome do Noivo</label>
                <input type="text" className="input" placeholder="Ex: João" value={quickForm.groom} onChange={e => setQuickForm(p => ({ ...p, groom: e.target.value }))} required />
                {groomError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomError}</div>}
              </div>
              <div className="field">
                <label className="label">Data (Opcional)</label>
                <input type="date" className="input" value={quickForm.date} onChange={e => setQuickForm(p => ({ ...p, date: e.target.value }))} />
                {dateError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {dateError}</div>}
              </div>
            </div>
            <button type="submit" disabled={!!(brideError || groomError || dateError)} className="btn btn-primary" style={{ width: "100%", color: "white", padding: "1rem" }}>
              Criar e Editar <ChevronRight size={18} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function InvitationCard({ inv, guests, onDelete, supportConfig }: { inv: Invitation; guests: Guest[]; onDelete: () => void; supportConfig: { support_email: string; support_msisdn: string } }) {
  const tmpl = getTemplate(inv.templateId || "onyx");
  const totalGuests = guests.reduce((a, g) => a + g.count, 0);
  const confirmed = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);
  const createdDate = new Date(inv.createdAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });

  // Outer score & level calculation
  const hasMusic = !!inv.musicUrl && inv.musicUrl !== "none";
  const prefersNoMusic = inv.musicUrl === "none";
  const isMusicSet = hasMusic || prefersNoMusic;

  const hasGallery = inv.galleryImages && inv.galleryImages.length > 0;
  const isGalleryEnabled = !!inv.showGallery;
  
  const hasStory = !!inv.showStory && !!inv.storyContent && inv.storyContent.trim().length > 0;
  const isStorySet = !inv.showStory || hasStory;

  const hasRegistry = !!inv.showRegistry && ((inv.registryItems && inv.registryItems.length > 0) || (inv.registryAccounts && inv.registryAccounts.length > 0));
  const isRegistrySet = !inv.showRegistry || hasRegistry;

  // Welcome text check
  const welcome = inv.welcomeText ? inv.welcomeText.trim() : "";
  const isWelcomeEmpty = welcome === "";
  const isWelcomeDefault = welcome === "Convidam vos ao";
  const welcomeScore = isWelcomeEmpty ? 0 : (isWelcomeDefault ? 4 : 10);

  // Parents text check
  const parents = inv.parentsText ? inv.parentsText.trim() : "";
  const isParentsEmpty = parents === "";
  const isParentsDefault = parents === "Com a bênção de Deus";
  const parentsScore = isParentsEmpty ? 0 : (isParentsDefault ? 4 : 10);

  // Adjusted scoring to make Adding Guests part of the game (10%)
  const hasGuestsAdded = guests.length > 0;

  let score = 5; // base score for creation (5%)
  if (isMusicSet) score += 10;
  if (hasGallery) score += 10; // adjusted from 15% to 10%
  if (isGalleryEnabled) score += 10;
  if (isStorySet) score += 10;
  score += 5; // Estilo & Cores (5%)
  if (isRegistrySet) score += 10;
  score += welcomeScore;
  score += 10; // Efeitos Especiais (10% - always completed)
  if (hasGuestsAdded) score += 10; // Adicionar Convidados (10%)
  
  if (inv.showParents === false) {
    score += 10;
  } else {
    score += parentsScore;
  }

  // Dynamic Level/Title of the Couple
  let levelTitle = "Iniciantes 💍";
  let levelColor = "hsl(var(--p))";
  let levelBg = "hsl(var(--p)/0.08)";

  if (score >= 100) {
    levelTitle = "Noivos do Ano! 👑";
    levelColor = "hsl(145 60% 45%)";
    levelBg = "hsl(145 60% 50%/0.08)";
  } else if (score >= 90) {
    levelTitle = "Mestres ✨";
    levelColor = "hsl(280 80% 50%)";
    levelBg = "hsl(280 80% 50%/0.08)";
  } else if (score >= 70) {
    levelTitle = "Sintonia 💖";
    levelColor = "hsl(340 80% 50%)";
    levelBg = "hsl(340 80% 50%/0.08)";
  } else if (score >= 40) {
    levelTitle = "Planeadores 📋";
    levelColor = "hsl(35 80% 50%)";
    levelBg = "hsl(35 80% 50%/0.08)";
  }

  return (
    <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.75rem", overflow: "hidden", transition: "transform 0.3s, box-shadow 0.3s", cursor: "default" }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 20px 50px ${tmpl.colors.primary}25`; }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = "none"; (e.currentTarget as HTMLDivElement).style.boxShadow = "none"; }}>

      {/* Template preview header */}
      <div style={{ height: 100, background: `linear-gradient(135deg, ${tmpl.colors.bg}, ${tmpl.colors.card})`, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", background: tmpl.colors.primary, opacity: 0.12, top: -80, right: -60 }} />
        {/* Mini preview elements */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {inv.brideImage ? (
            <img src={inv.brideImage} alt="" style={{ width: 44, height: 54, borderRadius: "0.75rem", objectFit: "cover", transform: "rotate(-4deg)", border: `2px solid ${tmpl.colors.primary}50` }} />
          ) : (
            <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${tmpl.colors.primary}20`, transform: "rotate(-4deg)" }} />
          )}
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Heart fill="white" color="white" size={12} />
          </div>
          {inv.groomImage ? (
            <img src={inv.groomImage} alt="" style={{ width: 44, height: 54, borderRadius: "0.75rem", objectFit: "cover", transform: "rotate(4deg)", border: `2px solid ${tmpl.colors.secondary}50` }} />
          ) : (
            <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${tmpl.colors.secondary}20`, transform: "rotate(4deg)" }} />
          )}
        </div>
        {/* Status badge */}
        <div style={{ position: "absolute", top: "0.75rem", right: "0.75rem", display: "flex", gap: "0.4rem" }}>
          {!inv.isPaid && (
            <span className="badge badge-pending" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", background: "hsl(45 90% 55%/0.15)", color: "hsl(45 90% 40%)", border: "1px solid hsl(45 90% 55%/0.4)", fontWeight: 700 }}>
              <Clock size={10} /> Pendente
            </span>
          )}
          <span className={`badge ${inv.status === "PUBLISHED" ? "badge-confirmed" : "badge-pending"}`}>
            {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
          </span>
        </div>
        {/* Template name */}
        <div style={{ position: "absolute", bottom: "0.75rem", left: "0.75rem", display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.7rem", fontWeight: 700, color: tmpl.colors.primary, background: `${tmpl.colors.bg}cc`, padding: "0.2rem 0.6rem", borderRadius: "999px" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: tmpl.colors.primary }} />
          {tmpl.name}
        </div>
      </div>

      {/* Card body */}
      <div className="invitation-card-body" style={{ padding: "1.25rem 1.5rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.35rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {inv.brideName} &amp; {inv.groomName}
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
          {inv.eventDate ? (
            <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <Calendar size={13} />{(() => {
                const parts = inv.eventDate.split('T')[0].split('-');
                if (parts.length === 3) {
                  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
                  const month = months[parseInt(parts[1], 10) - 1];
                  return `${parts[2]} de ${month}. de ${parts[0]}`;
                }
                return inv.eventDate;
              })()}
            </span>
          ) : (
            <span style={{ color: "hsl(var(--fg2))" }}>Data a definir</span>
          )}
          <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <Users size={13} />{totalGuests} convidados
          </span>
        </div>

        {/* Centro de Excelência rating indicator */}
        <div style={{ marginBottom: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "hsl(var(--fg2))", marginBottom: "0.4rem" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
              ⭐ Excelência do Convite
            </span>
            <span style={{ 
              fontWeight: 700, 
              color: levelColor, 
              background: levelBg, 
              padding: "0.1rem 0.5rem", 
              borderRadius: "0.35rem", 
              fontSize: "0.68rem" 
            }}>
              {levelTitle} ({score}%)
            </span>
          </div>
          <div style={{ height: 4, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${score}%`, background: `linear-gradient(90deg, hsl(var(--p)), ${levelColor})`, borderRadius: 999, transition: "width 0.5s" }} />
          </div>
        </div>

        {/* Guest progress bar */}
        {totalGuests > 0 && (
          <div style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "hsl(var(--fg2))", marginBottom: "0.4rem" }}>
              <span>Confirmações</span>
              <span style={{ fontWeight: 700, color: "hsl(145 60% 50%)" }}>{confirmed}/{totalGuests}</span>
            </div>
            <div style={{ height: 4, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${totalGuests > 0 ? (confirmed / totalGuests) * 100 : 0}%`, background: `linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))`, borderRadius: 999, transition: "width 0.5s" }} />
            </div>
          </div>
        )}

        {/* Payment and Activate banners */}
        {!inv.isPaid && inv.payment?.status === "PENDING" && (
          <div style={{ background: "hsl(45 90% 55%/0.1)", border: "1px solid hsl(45 90% 55%/0.3)", borderRadius: "1rem", padding: "0.75rem 1rem", marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <Clock size={15} color="hsl(45 90% 40%)" />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(45 90% 35%)" }}>Pagamento Pendente</span>
            </div>
            <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
              O seu pagamento de {(inv.payment.amount / 100).toFixed(2)} MT está em verificação.
              Em caso de dúvidas, contacte: <strong>{supportConfig.support_msisdn}</strong> ou <strong>{supportConfig.support_email}</strong>.
            </p>
          </div>
        )}

        {!inv.isPaid && inv.payment?.status === "REJECTED" && (
          <div style={{ background: "hsl(0 80% 60%/0.1)", border: "1px solid hsl(0 80% 60%/0.3)", borderRadius: "1rem", padding: "0.75rem 1rem", marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <Zap size={15} color="hsl(0 80% 40%)" />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(0 80% 40%)" }}>Pagamento Rejeitado</span>
            </div>
            <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", lineHeight: 1.4, marginBottom: "0.5rem" }}>
              Não foi possível verificar o pagamento de {(inv.payment.amount / 100).toFixed(2)} MT.
              {inv.payment.adminNote && <span> Motivo: {inv.payment.adminNote}</span>}
            </p>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <Link href={`/dashboard/${inv.id}/upgrade`} className="btn" style={{ fontSize: "0.7rem", padding: "0.3rem 0.6rem", background: "hsl(0 80% 60%)", color: "white" }}>Tentar Novamente</Link>
              <span style={{ fontSize: "0.7rem", color: "hsl(var(--fg2))" }}>ou ligue {supportConfig.support_msisdn}</span>
            </div>
          </div>
        )}

        {/* Activate banner for unpaid invites with NO pending/rejected payments */}
        {!inv.isPaid && (!inv.payment || (inv.payment.status !== "PENDING" && inv.payment.status !== "REJECTED")) && (
          <Link
            href={`/dashboard/${inv.id}/upgrade`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              background: "linear-gradient(135deg, hsl(45 90% 55%/0.12), hsl(35 95% 60%/0.08))",
              border: "1px solid hsl(45 90% 55%/0.35)",
              borderRadius: "1rem",
              padding: "0.75rem 1rem",
              marginBottom: "0.75rem",
              textDecoration: "none",
              transition: "background 0.2s",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Zap size={15} color="hsl(45 90% 40%)" />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(45 90% 35%)" }}>Activar Convite</span>
            </div>
            <ChevronRight size={14} color="hsl(45 90% 40%)" />
          </Link>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <Link href={`/dashboard/${inv.id}`} className="btn btn-primary" style={{ flex: 1, color: "white", fontSize: "0.875rem", padding: "0.7rem 1rem" }}>
            Gerir <ChevronRight size={15} />
          </Link>
          <button className="btn btn-ghost" style={{ padding: "0.7rem 0.9rem", fontSize: "0.875rem" }}
            onClick={() => window.open(`/invite/${inv.id}`, "_blank")} title="Ver convite">
            <ExternalLink size={16} />
          </button>
          {inv.isPaid && (
            <button className="btn btn-ghost" style={{ padding: "0.7rem 0.9rem", fontSize: "0.875rem", color: "hsl(145 60% 40%)", border: "1px solid hsl(145 60% 50%/0.3)" }}
              onClick={() => window.open(`/dashboard/receipt/${inv.id}`, "_blank")} title="Ver Recibo de Pagamento">
              📄
            </button>
          )}
          <button
            style={{ padding: "0.7rem 0.9rem", borderRadius: "999px", border: "1px solid hsl(var(--border))", background: "transparent", cursor: "pointer", color: "hsl(0 80% 60%)", transition: "all 0.2s", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "hsl(0 80% 60%/0.1)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "hsl(0 80% 60%/0.3)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; (e.currentTarget as HTMLButtonElement).style.borderColor = "hsl(var(--border))"; }}
            onClick={onDelete} title="Eliminar">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ hasInvitations }: { hasInvitations: boolean }) {
  return (
    <div style={{ textAlign: "center", padding: "6rem 2rem" }}>
      <div style={{ width: "6rem", height: "6rem", borderRadius: "2rem", background: "linear-gradient(135deg, hsl(var(--p)/0.15), hsl(var(--p2)/0.1))", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
        {hasInvitations ? <Search size={36} style={{ color: "hsl(var(--p))", opacity: 0.5 }} /> : <LayoutGrid size={36} style={{ color: "hsl(var(--p))" }} />}
      </div>
      <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "1rem" }}>
        {hasInvitations ? "Nenhum resultado" : "Sem convites ainda"}
      </h2>
      <p style={{ color: "hsl(var(--fg2))", maxWidth: 420, margin: "0 auto 2.5rem", lineHeight: 1.7 }}>
        {hasInvitations
          ? "Nenhum convite corresponde à sua pesquisa."
          : "Crie o seu primeiro convite de casamento digital e comece a partilhar com os seus convidados."}
      </p>
      {!hasInvitations && (
        <Link href="/onboarding" className="btn btn-primary" style={{ color: "white", fontSize: "1rem", padding: "1rem 2.5rem" }}>
          <Plus size={18} /> Criar Primeiro Convite
        </Link>
      )}
    </div>
  );
}
