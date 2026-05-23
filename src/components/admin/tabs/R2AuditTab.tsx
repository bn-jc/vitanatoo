"use client";
import { useState, useEffect } from "react";
import { Loader2, Database, AlertTriangle, Trash2, Image as ImageIcon, File as FileIcon, Video, CheckCircle } from "lucide-react";

const formatSize = (bytes: number) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

export function R2AuditTab() {
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditMetrics, setAuditMetrics] = useState<{
    totalFiles: number;
    totalSize: number;
    dbReferences: number;
    mismatchCount: number;
  } | null>(null);
  const [orphans, setOrphans] = useState<{
    key: string;
    size: number;
    lastModified: string;
  }[]>([]);
  const [cleaning, setCleaning] = useState(false);
  const [showCleanConfirmation, setShowCleanConfirmation] = useState(false);

  useEffect(() => {
    loadAuditData();
  }, []);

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

  const handleCleanOrphans = async () => {
    setCleaning(true);
    try {
      const res = await fetch("/api/admin/r2", { method: "DELETE" });
      if (res.ok) {
        await loadAuditData();
        setShowCleanConfirmation(false);
      } else {
        alert("Falha ao limpar ficheiros.");
      }
    } catch (err) {
      console.error(err);
      alert("Ocorreu um erro ao limpar ficheiros.");
    } finally {
      setCleaning(false);
    }
  };

  if (auditLoading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
        <span style={{ color: "hsl(var(--fg2))", fontWeight: 500 }}>A analisar o Cloudflare R2...</span>
      </div>
    );
  }

  return (
    <div className="anim-up">
      {/* R2 Stats */}
      {auditMetrics && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.25rem", marginBottom: "2.5rem" }}>
          <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
            <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(200 80% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(200 80% 50%)" }}>
              <Database size={24} />
            </div>
            <div>
              <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Total Armazenado</div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{formatSize(auditMetrics.totalSize)}</div>
            </div>
          </div>
          <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
            <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--p))" }}>
              <FileIcon size={24} />
            </div>
            <div>
              <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Ficheiros no Bucket</div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "hsl(var(--fg))" }}>{auditMetrics.totalFiles}</div>
            </div>
          </div>
          <div className="stat-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
            <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1rem", background: auditMetrics.mismatchCount > 0 ? "hsl(0 80% 60%/0.1)" : "hsl(145 60% 50%/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: auditMetrics.mismatchCount > 0 ? "hsl(0 80% 60%)" : "hsl(145 60% 50%)" }}>
              <AlertTriangle size={24} />
            </div>
            <div>
              <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", fontWeight: 500 }}>Ficheiros Órfãos</div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, color: auditMetrics.mismatchCount > 0 ? "hsl(0 80% 60%)" : "hsl(var(--fg))" }}>
                {auditMetrics.mismatchCount}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orphans List */}
      {orphans.length > 0 ? (
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
            <div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <AlertTriangle color="hsl(0 80% 60%)" size={20} />
                Ficheiros Sem Referência na Base de Dados
              </h3>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                Estes ficheiros estão a ocupar espaço no R2 mas não estão associados a nenhum convite.
              </p>
            </div>
            <button
              onClick={() => setShowCleanConfirmation(true)}
              className="btn"
              style={{ background: "hsl(0 80% 60%/0.1)", color: "hsl(0 80% 60%)", border: "1px solid hsl(0 80% 60%/0.2)" }}
            >
              <Trash2 size={16} /> Limpar {orphans.length} ficheiros
            </button>
          </div>

          <div style={{ maxHeight: "400px", overflowY: "auto", border: "1px solid hsl(var(--border))", borderRadius: "1rem" }}>
            {orphans.map(o => (
              <div key={o.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 1.5rem", borderBottom: "1px solid hsl(var(--border))" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div style={{ background: "hsl(var(--bg))", padding: "0.5rem", borderRadius: "0.5rem", color: "hsl(var(--fg2))" }}>
                    {o.key.match(/\.(mp4|mov|webm)$/i) ? <Video size={16} /> : <ImageIcon size={16} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem", wordBreak: "break-all" }}>{o.key}</div>
                    <div style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", marginTop: "0.2rem" }}>Modificado em: {new Date(o.lastModified).toLocaleString()}</div>
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
                  {formatSize(o.size)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ background: "hsl(145 60% 50%/0.1)", border: "1px solid hsl(145 60% 50%/0.3)", borderRadius: "1.5rem", padding: "3rem", textAlign: "center", color: "hsl(145 60% 40%)" }}>
          <CheckCircle size={48} style={{ margin: "0 auto 1rem auto", opacity: 0.8 }} />
          <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem" }}>Tudo Limpo!</h3>
          <p style={{ opacity: 0.9 }}>O bucket R2 está perfeitamente sincronizado com a base de dados. Não foram encontrados ficheiros órfãos.</p>
        </div>
      )}

      {/* Clean Confirmation Modal */}
      {showCleanConfirmation && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="glass modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.1)", color: "hsl(0 80% 60%)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem auto" }}>
              <AlertTriangle size={32} />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Aviso Irreversível</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem", marginBottom: "2rem" }}>
              Tem a certeza que deseja eliminar permanentemente <strong>{orphans.length} ficheiros</strong> do Cloudflare R2? Esta ação não pode ser desfeita e os ficheiros serão apagados para sempre.
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button onClick={() => setShowCleanConfirmation(false)} className="btn btn-ghost" style={{ flex: 1 }} disabled={cleaning}>
                Cancelar
              </button>
              <button onClick={handleCleanOrphans} className="btn" style={{ flex: 1, background: "hsl(0 80% 60%)", color: "white", border: "none" }} disabled={cleaning}>
                {cleaning ? <Loader2 className="spin" size={16} /> : "Sim, Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
