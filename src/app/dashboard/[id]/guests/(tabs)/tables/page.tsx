"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Plus, Trash2, ChevronRight, X, Heart, ArrowLeft, ExternalLink } from "lucide-react";
import { useGuestContext } from "../layout";
import { saveTable, deleteTable, type Table } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import Portal from "@/components/ui/Portal";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function SeatingChartPage() {
  const { id } = useParams<{ id: string }>();
  const { success } = useToast();
  const {
    inv,
    guests,
    setGuests,
    tables,
    setTables,
    setConfirmModal,
    togglePublish
  } = useGuestContext();

  const [expandedTables, setExpandedTables] = useState<string[]>([]);
  const [showTableForm, setShowTableForm] = useState(false);
  const [tableForm, setTableForm] = useState({ name: "", capacity: 10 });

  if (!inv) return null;

  const toggleTableExpand = (tId: string) => {
    setExpandedTables(prev =>
      prev.includes(tId) ? prev.filter(id => id !== tId) : [...prev, tId]
    );
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableForm.name.trim()) return;

    const newTable: Omit<Table, "id"> & { id?: string } = {
      invitationId: id as string,
      name: tableForm.name,
      capacity: tableForm.capacity
    };

    const saved = await saveTable(newTable as Table);
    if (saved) {
      setTables(prev => [...prev, saved]);
      setTableForm({ name: "", capacity: 10 });
      setShowTableForm(false);
      success("Mesa criada!");
    }
  };

  const handleDeleteTable = (tId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover Mesa",
      description: "Tem a certeza que deseja remover esta mesa? Os convidados associados ficarão sem mesa.",
      onConfirm: async () => {
        const ok = await deleteTable(tId);
        if (ok) {
          setTables(prev => prev.filter(t => t.id !== tId));
          setGuests(prev => prev.map(g => g.tableId === tId ? { ...g, tableId: undefined } : g));
          success("Mesa removida.");
        }
      }
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile" style={{ textDecoration: "none" }}>
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
          </div>
          
          <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
            Mapa de Mesas
          </h2>

          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              type="button"
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/${inv.slug}/preview`, "_blank")}>
              <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
            <button
              type="button"
              className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
              onClick={togglePublish}>
              {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: 1000 }}>
        <div className="anim-up">
      <div className="hide-mobile" style={{ display: "flex", justifyContent: "flex-end", marginBottom: "2rem" }}>
        <button className="btn btn-primary" style={{ color: "white" }} onClick={() => setShowTableForm(true)}>
          <Plus size={18} /> Criar Nova Mesa
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
        {tables.map(t => {
          const seated = guests.filter(g => g.tableId === t.id).reduce((a, g) => a + g.count, 0);
          const tableGuests = guests.filter(g => g.tableId === t.id);
          const isExpanded = expandedTables.includes(t.id);
          return (
            <div key={t.id} className="glass hover-scale" style={{ padding: "1.5rem", cursor: "pointer" }} onClick={() => toggleTableExpand(t.id)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>{t.name}</h3>
                  <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem" }}>Capacidade: {t.capacity} lugares</p>
                </div>
                <button className="btn btn-ghost" style={{ color: "hsl(var(--error))", padding: "0.5rem" }} onClick={(e) => { e.stopPropagation(); handleDeleteTable(t.id); }}>
                  <Trash2 size={16} />
                </button>
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.5rem" }}>
                  <span style={{ fontWeight: 600, color: seated > t.capacity ? "hsl(var(--error))" : undefined }}>Ocupação</span>
                  <span style={{ color: seated > t.capacity ? "hsl(var(--error))" : undefined, fontWeight: seated > t.capacity ? 700 : undefined }}>{seated} / {t.capacity}</span>
                </div>
                <div style={{ height: 6, borderRadius: 3, background: "hsl(var(--card2))", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, (seated / t.capacity) * 100)}%`, background: seated > t.capacity ? "hsl(var(--error))" : "hsl(var(--p))" }} />
                </div>
                {seated > t.capacity && (
                  <div style={{ color: "hsl(var(--error))", fontSize: "0.75rem", marginTop: "0.5rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    ⚠️ Capacidade excedida em {seated - t.capacity} lugar(es)!
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem", color: "hsl(var(--p))", fontWeight: 600, borderTop: "1px dashed hsl(var(--border))", paddingTop: "0.75rem", marginBottom: isExpanded ? "1rem" : 0 }}>
                <span>Convidados ocupando ({tableGuests.length})</span>
                <ChevronRight size={16} style={{ transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }} />
              </div>

              {isExpanded && (
                <div className="anim-up" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {tableGuests.map(g => (
                    <div key={g.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", padding: "0.4rem 0.75rem", background: "hsl(var(--card2)/0.5)", borderRadius: "0.5rem" }}>
                      <span>{g.name}</span>
                      <span style={{ fontWeight: 700 }}>{g.count}</span>
                    </div>
                  ))}
                  {tableGuests.length === 0 && <p style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", textAlign: "center", padding: "1rem" }}>Nenhum convidado nesta mesa.</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* CREATE TABLE MODAL */}
      {showTableForm && (
        <Portal>
          <div 
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowTableForm(false);
              }
            }}
            style={{ 
              position: "fixed", 
              inset: 0, 
              background: "rgba(0,0,0,0.75)", 
              backdropFilter: "blur(12px)", 
              zIndex: 300, 
              padding: "2rem 1rem",
              overflowY: "auto"
            }}
          >
            <div className="auth-card modal-container anim-up" style={{ 
              width: "100%", 
              maxWidth: 460, 
              boxSizing: "border-box",
              background: "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
              border: "1px solid hsl(var(--border))",
              boxShadow: "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
              padding: "2rem",
              borderRadius: "1.5rem",
              margin: "2rem auto"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                <h2 style={{ fontSize: "1.4rem", fontWeight: 700, fontFamily: "var(--serif)" }}>Nova Mesa</h2>
                <button 
                  type="button"
                  onClick={() => setShowTableForm(false)} 
                  className="btn btn-ghost" 
                  style={{ 
                    padding: "0.4rem",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "2.25rem",
                    height: "2.25rem",
                    transition: "all 0.2s"
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddTable} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div className="field">
                  <label className="label">Nome da Mesa</label>
                  <div className="input-wrap">
                    <svg className="input-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "hsl(var(--fg2)/0.7)" }}><path d="M4 12h16"/><path d="M4 18h16"/><path d="M4 6h16"/><path d="M12 6v12"/></svg>
                    <input type="text" required className="input" placeholder="Ex: Mesa dos Noivos, Mesa 1..." value={tableForm.name} onChange={e => setTableForm(p => ({ ...p, name: e.target.value }))} />
                  </div>
                </div>
                <div className="field">
                  <label className="label">Capacidade (Lugares)</label>
                  <div className="input-wrap">
                    <svg className="input-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "hsl(var(--fg2)/0.7)" }}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    <input type="number" min="1" className="input" value={tableForm.capacity} onChange={e => setTableForm(p => ({ ...p, capacity: parseInt(e.target.value) || 10 }))} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ color: "white", marginTop: "1.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", width: "100%" }}>
                  <Plus size={16} />
                  <span>Criar Mesa</span>
                </button>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* Mobile FAB — Create Table */}
      <Portal>
        <button
          onClick={() => {
            setTableForm({ name: "", capacity: 10 });
            setShowTableForm(true);
          }}
          className="fab"
          aria-label="Criar Nova Mesa"
          style={{ color: "white" }}
        >
          <Plus size={24} />
        </button>
      </Portal>
        </div>
      </main>
    </div>
  );
}
