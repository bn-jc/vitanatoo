"use client";
import { useState, useEffect } from "react";
import { Search, Plus, Trash2, UserPlus, ChevronDown, ChevronUp, ShieldCheck, Loader2, CreditCard, Key } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

interface UserWithCount {
  id: string;
  name: string;
  phone: string;
  role: string;
  createdAt: string;
  _count: { invitations: number };
  invitations: any[];
}

export function UsersTab({ onTotalUsersChange }: { onTotalUsersChange?: (count: number) => void }) {
  const { success, error } = useToast();
  const [users, setUsers] = useState<UserWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedUsers, setExpandedUsers] = useState<Record<string, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [addAdminLoading, setAddAdminLoading] = useState(false);
  const [addAdminError, setAddAdminError] = useState<string | null>(null);
  const [addAdminForm, setAddAdminForm] = useState({ name: "", phone: "", password: "", role: "ADMIN" });

  const [selectedUserForPassword, setSelectedUserForPassword] = useState<UserWithCount | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [changePasswordLoading, setChangePasswordLoading] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        if (onTotalUsersChange) {
          onTotalUsersChange(data.users?.length || 0);
        }
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleUserExpanded = (id: string) => {
    setExpandedUsers(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDeleteUser = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      if (res.ok) {
        setUsers(users.filter(u => u.id !== id));
        setConfirmDelete(null);
      } else {
        let errorMessage = "Erro desconhecido";
        try {
          const data = await res.json();
          errorMessage = data.error || errorMessage;
        } catch {
          // Response is not JSON
        }
        error(`Erro ao apagar utilizador: ${errorMessage}`);
      }
    } catch (err) {
      console.error(err);
      error("Ocorreu um erro ao apagar utilizador.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForPassword) return;

    setChangePasswordLoading(true);
    setChangePasswordError(null);

    try {
      const res = await fetch(`/api/admin/users/${selectedUserForPassword.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword })
      });

      if (res.ok) {
        setSelectedUserForPassword(null);
        setNewPassword("");
        success("Palavra-passe alterada com sucesso!");
      } else {
        const data = await res.json();
        setChangePasswordError(data.error || "Erro ao alterar palavra-passe.");
      }
    } catch (err) {
      setChangePasswordError("Erro de conexão. Tente novamente.");
    } finally {
      setChangePasswordLoading(false);
    }
  };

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
        setShowAddAdminModal(false);
        setAddAdminForm({ name: "", phone: "", password: "", role: "ADMIN" });
        loadUsers();
      } else {
        const data = await res.json();
        setAddAdminError(data.error || "Erro ao adicionar administrador");
      }
    } catch (err) {
      setAddAdminError("Erro de conexão. Tente novamente.");
    } finally {
      setAddAdminLoading(false);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.phone.includes(search)
  );

  if (loading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="anim-up">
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
            style={{ borderRadius: "999px", padding: "0 1.5rem", gap: "0.5rem" }}
          >
            <UserPlus size={16} /> <span className="hide-mobile">Novo Utilizador</span>
          </button>
        </div>
      </div>

      {/* Users List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filteredUsers.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "hsl(var(--fg2))" }}>
            Nenhum utilizador encontrado.
          </div>
        ) : (
          filteredUsers.map(u => (
            <div key={u.id} className="user-row" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", padding: "1.25rem 1.5rem", cursor: "pointer" }} onClick={() => toggleUserExpanded(u.id)}>
                <div style={{ width: "3rem", height: "3rem", borderRadius: "50%", background: u.role === "ADMIN" ? "hsl(280 80% 50%/0.1)" : u.role === "ACCOUNTING" ? "hsl(200 80% 50%/0.1)" : "hsl(var(--p)/0.1)", color: u.role === "ADMIN" ? "hsl(280 80% 50%)" : u.role === "ACCOUNTING" ? "hsl(200 80% 50%)" : "hsl(var(--p))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", fontWeight: 700, marginRight: "1.25rem", flexShrink: 0 }}>
                  {u.name.charAt(0).toUpperCase()}
                </div>
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.2rem" }}>
                    <h3 style={{ fontWeight: 700, fontSize: "1.05rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.name}</h3>
                    {u.role === "ADMIN" && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.65rem", fontWeight: 800, background: "hsl(280 80% 50%/0.1)", color: "hsl(280 80% 50%)", padding: "0.2rem 0.5rem", borderRadius: "999px" }}>
                        <ShieldCheck size={12} /> ADMIN
                      </span>
                    )}
                    {u.role === "ACCOUNTING" && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.65rem", fontWeight: 800, background: "hsl(200 80% 50%/0.1)", color: "hsl(200 80% 50%)", padding: "0.2rem 0.5rem", borderRadius: "999px" }}>
                        <CreditCard size={12} /> CONTABILISTA
                      </span>
                    )}
                  </div>
                  <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
                    <span>{u.phone}</span>
                    <span className="hide-mobile">•</span>
                    <span>Registado a {new Date(u.createdAt).toLocaleDateString("pt-PT")}</span>
                    <span>•</span>
                    <span style={{ fontFamily: "monospace", fontSize: "0.75rem", background: "hsl(var(--bg))", color: "hsl(var(--fg))", padding: "0.15rem 0.4rem", borderRadius: "0.25rem", border: "1px solid hsl(var(--border))" }}>ID: {u.id}</span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
                  <div className="hide-mobile" style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{u._count.invitations}</div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Convites</div>
                  </div>
                  <div style={{ color: "hsl(var(--fg2))", padding: "0.5rem" }}>
                    {expandedUsers[u.id] ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </div>
              </div>

              {expandedUsers[u.id] && (
                <div style={{ borderTop: "1px solid hsl(var(--border))", padding: "1.5rem", background: "hsl(var(--bg)/0.5)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "1rem" }}>
                    <h4 style={{ fontWeight: 600, fontSize: "0.95rem" }}>Convites do Utilizador</h4>
                    <div className="responsive-btn-group">
                      <button
                        onClick={() => setSelectedUserForPassword(u)}
                        className="btn btn-ghost"
                        style={{ color: "hsl(var(--p))", fontSize: "0.85rem", padding: "0.4rem 0.8rem", display: "flex", alignItems: "center", gap: "0.4rem" }}
                      >
                        <Key size={14} /> Alterar Palavra-passe
                      </button>
                      <button
                        onClick={() => setConfirmDelete(u.id)}
                        className="btn btn-ghost"
                        style={{ color: "hsl(0 80% 60%)", fontSize: "0.85rem", padding: "0.4rem 0.8rem", display: "flex", alignItems: "center", gap: "0.4rem" }}
                      >
                        <Trash2 size={14} /> Apagar Utilizador
                      </button>
                    </div>
                  </div>

                  {u.invitations && u.invitations.length > 0 ? (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "1rem" }}>
                      {u.invitations.map((inv: any) => (
                        <div key={inv.id} style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1rem", padding: "1rem" }}>
                          <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>{inv.title || "Convite sem título"}</div>
                          <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                            <span>{new Date(inv.eventDate).toLocaleDateString("pt-PT")}</span>
                            <span style={{ color: inv.status === "PUBLISHED" ? "hsl(145 60% 50%)" : "hsl(var(--fg2))", fontWeight: inv.status === "PUBLISHED" ? 700 : 500 }}>
                              {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
                            </span>
                          </div>
                          <a href={`/invite/${inv.id}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ width: "100%", fontSize: "0.8rem", padding: "0.4rem", background: "hsl(var(--bg))" }}>
                            Ver Convite
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontStyle: "italic" }}>
                      Este utilizador ainda não criou convites.
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="glass modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 400, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.1)", color: "hsl(0 80% 60%)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem auto" }}>
              <Trash2 size={32} />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Apagar Utilizador?</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem", marginBottom: "2rem" }}>
              Esta ação irá eliminar o utilizador e <strong>todos os convites</strong> associados ao mesmo de forma permanente.
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button onClick={() => setConfirmDelete(null)} className="btn btn-ghost" style={{ flex: 1 }}>
                Cancelar
              </button>
              <button onClick={() => handleDeleteUser(confirmDelete)} className="btn" style={{ flex: 1, background: "hsl(0 80% 60%)", color: "white", border: "none" }}>
                Sim, Apagar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Admin Modal */}
      {showAddAdminModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="glass modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%" }}>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Novo Utilizador Administrativo</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
              Registe um novo utilizador com privilégios de acesso administrativo à plataforma.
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
                  type="tel" required placeholder="Ex: 841234567" className="input"
                  value={addAdminForm.phone} onChange={e => setAddAdminForm(p => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="label">Palavra-passe</label>
                <input
                  type="password" required placeholder="Mínimo 6 caracteres" className="input" minLength={6}
                  value={addAdminForm.password} onChange={e => setAddAdminForm(p => ({ ...p, password: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="label">Função / Privilégios</label>
                <select
                  className="input"
                  value={addAdminForm.role}
                  onChange={e => setAddAdminForm(p => ({ ...p, role: e.target.value }))}
                  style={{ width: "100%", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--fg))", padding: "0.75rem", borderRadius: "0.75rem", fontFamily: "var(--font)", outline: "none" }}
                >
                  <option value="ADMIN">Administrador (ADMIN - Acesso Total)</option>
                  <option value="ACCOUNTING">Contabilista (ACCOUNTING - Pagamentos)</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                <button type="button" onClick={() => setShowAddAdminModal(false)} className="btn btn-ghost" style={{ flex: 1 }} disabled={addAdminLoading}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, color: "white" }} disabled={addAdminLoading}>
                  {addAdminLoading ? <Loader2 className="spin" size={18} /> : "Criar Utilizador"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {selectedUserForPassword && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="glass modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%" }}>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Alterar Palavra-passe</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
              Defina uma nova palavra-passe para o utilizador <strong>{selectedUserForPassword.name}</strong>.
            </p>

            {changePasswordError && (
              <div style={{ background: "rgba(248,113,113,0.1)", color: "#F87171", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "0.75rem", padding: "0.75rem 1rem", fontSize: "0.85rem", marginBottom: "1.25rem", textAlign: "left", fontWeight: 500 }}>
                {changePasswordError}
              </div>
            )}

            <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: "1.25rem", textAlign: "left" }}>
              <div className="field">
                <label className="label">Nova Palavra-passe</label>
                <input
                  type="password" required placeholder="Mínimo 6 caracteres" className="input" minLength={6}
                  value={newPassword} onChange={e => setNewPassword(e.target.value)}
                  style={{ width: "100%", padding: "0.75rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", color: "hsl(var(--fg))", outline: "none" }}
                />
              </div>

              <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                <button type="button" onClick={() => { setSelectedUserForPassword(null); setNewPassword(""); setChangePasswordError(null); }} className="btn btn-ghost" style={{ flex: 1 }} disabled={changePasswordLoading}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, color: "white" }} disabled={changePasswordLoading}>
                  {changePasswordLoading ? <Loader2 className="spin" size={18} /> : "Alterar Senha"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
