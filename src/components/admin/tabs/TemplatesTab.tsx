"use client";
import { useState, useEffect } from "react";
import { Loader2, Activity, Eye, Heart, CheckCircle } from "lucide-react";
import { TEMPLATES } from "@/lib/templates";

export function TemplatesTab() {
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [tmplList, setTmplList] = useState<any[]>([]);
  const [tmplMetadata, setTmplMetadata] = useState<Record<string, { isActive: boolean; isPremium: boolean }>>({});
  const [tmplPopularity, setTmplPopularity] = useState<Record<string, number>>({});

  useEffect(() => {
    loadTemplatesData();
  }, []);

  const loadTemplatesData = async () => {
    setTemplatesLoading(true);
    try {
      const res = await fetch("/api/admin/templates");
      if (res.ok) {
        const data = await res.json();
        setTmplMetadata(data.metadata || {});
        setTmplPopularity(data.popularity || {});
        
        // Merge code templates with DB overrides
        const mergedList = TEMPLATES.map((t: any) => {
          const meta = data.metadata?.[t.id] || {};
          return {
            ...t,
            isActive: meta.isActive !== undefined ? meta.isActive : true,
            isPremium: meta.isPremium !== undefined ? meta.isPremium : t.isPremium
          };
        });
        setTmplList(mergedList);
      }
    } catch (err) {
      console.error("Failed to load templates data:", err);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleToggleTemplate = async (templateId: string, field: "isActive" | "isPremium", currentValue: boolean) => {
    try {
      const res = await fetch("/api/admin/templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          updates: { [field]: !currentValue }
        })
      });
      if (res.ok) await loadTemplatesData();
    } catch (err) {
      console.error("Template update failed:", err);
    }
  };

  if (templatesLoading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="anim-up">
      {/* Template Stats */}
      <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2rem", flexWrap: "wrap" }}>
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem", padding: "1.5rem", flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", padding: "1rem", borderRadius: "1rem" }}>
            <Activity size={24} />
          </div>
          <div>
            <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Total de Templates</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>{TEMPLATES.length}</div>
          </div>
        </div>
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem", padding: "1.5rem", flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ background: "hsl(145 60% 50%/0.1)", color: "hsl(145 60% 50%)", padding: "1rem", borderRadius: "1rem" }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Templates Ativos</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>{tmplList.filter(t => t.isActive).length}</div>
          </div>
        </div>
      </div>

      {tmplList.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
          {tmplList.map(t => {
            const uses = tmplPopularity[t.id] || 0;
            const isCurrentlyActive = t.isActive;
            const isCurrentlyPremium = t.isPremium;

            return (
              <div key={t.id} style={{ 
                background: "hsl(var(--card))", 
                border: "1px solid hsl(var(--border))", 
                borderRadius: "1.5rem", 
                overflow: "hidden",
                opacity: isCurrentlyActive ? 1 : 0.6,
                transition: "opacity 0.2s"
              }}>
                <div style={{ height: "140px", background: `linear-gradient(135deg, ${t.colors.primary}, ${t.colors.secondary})`, position: "relative" }}>
                  <div style={{ position: "absolute", bottom: "1rem", left: "1rem", right: "1rem", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                    <div style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", color: "white", padding: "0.4rem 0.8rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600, display: "flex", gap: "0.4rem", alignItems: "center" }}>
                      <Heart size={12} fill="white" /> {uses} {uses === 1 ? "uso" : "usos"}
                    </div>
                  </div>
                </div>
                <div style={{ padding: "1.25rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                    <div>
                      <h4 style={{ fontWeight: 700, fontSize: "1.1rem" }}>{t.name}</h4>
                      <p style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>{t.description}</p>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
                    <button 
                      onClick={() => handleToggleTemplate(t.id, "isActive", isCurrentlyActive)}
                      className="btn"
                      style={{ 
                        flex: 1, 
                        padding: "0.5rem", 
                        borderRadius: "0.75rem", 
                        fontSize: "0.8rem",
                        border: isCurrentlyActive ? "1px solid hsl(145 60% 50%)" : "1px solid hsl(var(--border))",
                        background: isCurrentlyActive ? "hsl(145 60% 50%/0.1)" : "transparent",
                        color: isCurrentlyActive ? "hsl(145 60% 50%)" : "hsl(var(--fg))"
                      }}
                    >
                      {isCurrentlyActive ? "Ativo" : "Desativado"}
                    </button>
                    <button 
                      onClick={() => handleToggleTemplate(t.id, "isPremium", isCurrentlyPremium)}
                      className="btn"
                      style={{ 
                        flex: 1, 
                        padding: "0.5rem", 
                        borderRadius: "0.75rem", 
                        fontSize: "0.8rem",
                        border: isCurrentlyPremium ? "1px solid hsl(45 90% 55%)" : "1px solid hsl(var(--border))",
                        background: isCurrentlyPremium ? "hsl(45 90% 55%/0.1)" : "transparent",
                        color: isCurrentlyPremium ? "hsl(45 90% 55%)" : "hsl(var(--fg))"
                      }}
                    >
                      {isCurrentlyPremium ? "Premium ✨" : "Standard"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "3rem" }}>
          <p style={{ color: "hsl(var(--fg2))" }}>Nenhum dado de template disponível.</p>
        </div>
      )}
    </div>
  );
}
