"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2, RotateCcw, AlertTriangle } from "lucide-react";

interface DeletedItem {
  id: string;
  type: string;
  originalId: string;
  name: string;
  deletedBy: string;
  deletedAt: string;
}

export function RecycleBinTab() {
  const [items, setItems] = useState<DeletedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cleaningOrphans, setCleaningOrphans] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/recycle-bin");
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      } else {
        const err = await res.json();
        setError(err.error || "Não foi possível carregar a lixeira.");
      }
    } catch (err) {
      setError("Erro de rede ao conectar ao servidor.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleRestore = async (id: string) => {
    try {
      const res = await fetch("/api/admin/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "restore" })
      });
      if (res.ok) {
        alert("Item restaurado com sucesso!");
        fetchItems();
      } else {
        const err = await res.json();
        alert(err.error || "Erro ao restaurar");
      }
    } catch (e) {
      alert("Erro ao conectar ao servidor");
    }
  };

  const handlePurge = async (id: string) => {
    if (!confirm("Tem a certeza que deseja eliminar permanentemente este item? Esta acção removerá todos os dados do banco e eventuais imagens do storage e é irreversível!")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "purge" })
      });
      if (res.ok) {
        alert("Item eliminado permanentemente do sistema!");
        fetchItems();
      } else {
        const err = await res.json();
        alert(err.error || "Erro ao eliminar");
      }
    } catch (e) {
      alert("Erro ao conectar ao servidor");
    }
  };

  const handlePurgeAllFiles = async () => {
    const fileItems = items.filter(item => item.type === "FILE");
    if (fileItems.length === 0) return;
    
    if (!confirm(`Tem a certeza que deseja eliminar permanentemente todos os ${fileItems.length} ficheiros órfãos do Cloudflare R2? Esta ação é irreversível e os ficheiros serão excluídos do storage!`)) {
      return;
    }
    
    setCleaningOrphans(true);
    try {
      const res = await fetch("/api/admin/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "purge_all_files" })
      });
      if (res.ok) {
        alert("Todos os ficheiros órfãos R2 foram eliminados permanentemente!");
        fetchItems();
      } else {
        const err = await res.json();
        alert(err.error || "Erro ao eliminar ficheiros órfãos");
      }
    } catch (e) {
      alert("Erro ao conectar ao servidor");
    } finally {
      setCleaningOrphans(false);
    }
  };

  return (
    <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "2rem", marginTop: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700 }}>♻️ Lixeira do Sistema</h2>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            Administre os itens eliminados globalmente pela plataforma.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {(() => {
            const r2OrphansCount = items.filter(item => item.type === "FILE").length;
            if (r2OrphansCount > 0) {
              return (
                <button 
                  className="btn" 
                  style={{ 
                    fontSize: "0.85rem", 
                    padding: "0.5rem 1rem", 
                    background: "hsl(var(--error)/10)", 
                    color: "hsl(var(--error))", 
                    border: "1px solid hsl(var(--error)/20)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem"
                  }} 
                  onClick={handlePurgeAllFiles}
                  disabled={cleaningOrphans}
                >
                  {cleaningOrphans ? <Loader2 className="spin" size={14} /> : <Trash2 size={14} />}
                  Eliminar {r2OrphansCount} Órfãos R2
                </button>
              );
            }
            return null;
          })()}
          <button className="btn btn-ghost" style={{ fontSize: "0.85rem", padding: "0.5rem 1rem", border: "1px solid hsl(var(--border))" }} onClick={fetchItems}>
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "hsl(var(--error)/10)", border: "1px solid hsl(var(--error)/20)", color: "hsl(var(--error))", padding: "1rem", borderRadius: "1rem", marginBottom: "1.5rem" }}>
          <AlertTriangle size={18} />
          <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>{error}</span>
        </div>
      )}

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "4rem 0" }}>
          <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={36} />
        </div>
      ) : items.length === 0 ? (
        <div style={{ textAlign: "center", padding: "4rem 0", color: "hsl(var(--fg2))" }}>
          <Trash2 size={48} style={{ opacity: 0.25, marginBottom: "1rem" }} />
          <p style={{ fontWeight: 600 }}>Nenhum item eliminado encontrado na lixeira global.</p>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid hsl(var(--border))" }}>
                <th style={{ padding: "1rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Tipo</th>
                <th style={{ padding: "1rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Nome / Título</th>
                <th style={{ padding: "1rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Eliminado Por</th>
                <th style={{ padding: "1rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Data</th>
                <th style={{ padding: "1rem", color: "hsl(var(--fg2))", fontWeight: 600, textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid hsl(var(--border))", transition: "background 0.2s" }}>
                  <td style={{ padding: "1rem" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "999px", background: "hsl(var(--p)/15)", color: "hsl(var(--p))", textTransform: "uppercase" }}>
                      {item.type === "INVITATION" ? "Convite" : item.type === "GUEST" ? "Convidado" : item.type === "TABLE" ? "Mesa" : item.type === "MESSAGE" ? "Felicitação" : item.type === "USER" ? "Utilizador" : item.type}
                    </span>
                  </td>
                  <td style={{ padding: "1rem", fontWeight: 700 }}>{item.name}</td>
                  <td style={{ padding: "1rem", color: "hsl(var(--fg2))" }}>{item.deletedBy}</td>
                  <td style={{ padding: "1rem", color: "hsl(var(--fg2))" }}>
                    {new Date(item.deletedAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td style={{ padding: "1rem", textAlign: "right" }}>
                    <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                      <button 
                        onClick={() => handleRestore(item.id)}
                        className="btn btn-ghost" 
                        style={{ color: "hsl(145 60% 40%)", border: "1px solid hsl(145 60% 50%/0.2)", padding: "0.35rem 0.75rem", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                        title="Restaurar item"
                      >
                        <RotateCcw size={12} /> Restaurar
                      </button>
                      <button 
                        onClick={() => handlePurge(item.id)}
                        className="btn btn-ghost" 
                        style={{ color: "hsl(var(--error))", border: "1px solid hsl(var(--error)/0.2)", padding: "0.35rem 0.75rem", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                        title="Purgar permanentemente"
                      >
                        <Trash2 size={12} /> Purgar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
