"use client";
import React, { useEffect, useState } from "react";
import { Plus, Loader2, Trash2, RotateCcw } from "lucide-react";

interface RecycleBinModalProps {
  show: boolean;
  onClose: () => void;
  onRefreshRequired: () => void;
}

export default function RecycleBinModal({ show, onClose, onRefreshRequired }: RecycleBinModalProps) {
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
    if (show) {
      fetchRecycleBin();
    }
  }, [show]);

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
        onRefreshRequired();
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

  if (!show) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
      <div className="modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 600, width: "100%", maxHeight: "85vh", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700 }}>♻️ Lixeira</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost" style={{ padding: "0.5rem" }}><Plus size={20} style={{ transform: "rotate(45deg)" }} /></button>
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
                      type="button"
                      onClick={() => handleRestore(item.id)}
                      className="btn btn-ghost" 
                      style={{ color: "hsl(145 60% 40%)", border: "1px solid hsl(145 60% 50%/0.2)", padding: "0.4rem 0.8rem", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.25rem" }}
                      title="Restaurar"
                    >
                      <RotateCcw size={12} /> Restaurar
                    </button>
                    <button 
                      type="button"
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
          <button type="button" className="btn btn-primary" style={{ padding: "0.75rem 2rem", color: "white" }} onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
