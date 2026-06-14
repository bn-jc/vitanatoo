"use client";
import React, { useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Trash2, ChevronRight, X } from "lucide-react";
import { useGuestContext } from "../layout";
import { saveTable, deleteTable } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";

export default function SeatingChartPage() {
  const { id } = useParams<{ id: string }>();
  const { success } = useToast();
  const {
    inv,
    guests,
    setGuests,
    tables,
    setTables,
    setConfirmModal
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

    const newTable: any = {
      invitationId: id as string,
      name: tableForm.name,
      capacity: tableForm.capacity
    };

    const saved = await saveTable(newTable);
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
    <div className="anim-up">
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "2rem" }}>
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
        <div style={{ 
          position: "fixed", 
          inset: 0, 
          background: "rgba(0,0,0,0.5)", 
          backdropFilter: "blur(4px)", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center", 
          zIndex: 300, 
          padding: "2rem 1rem",
          overflowY: "auto"
        }}>
          <div className="auth-card modal-container anim-up" style={{ 
            width: "100%", 
            maxWidth: 480, 
            maxHeight: "calc(100vh - 4rem)", 
            overflowY: "auto",
            boxSizing: "border-box"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
              <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Nova Mesa</h2>
              <button onClick={() => setShowTableForm(false)} className="btn btn-ghost" style={{ padding: "0.5rem" }}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddTable} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Nome da Mesa</label>
                <input type="text" required className="input" placeholder="Ex: Mesa dos Noivos, Mesa 1..." value={tableForm.name} onChange={e => setTableForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="field">
                <label className="label">Capacidade (Lugares)</label>
                <input type="number" min="1" className="input" value={tableForm.capacity} onChange={e => setTableForm(p => ({ ...p, capacity: parseInt(e.target.value) || 10 }))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ color: "white", marginTop: "1rem" }}>Criar Mesa</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
