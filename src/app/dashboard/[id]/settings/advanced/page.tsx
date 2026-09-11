"use client";
import React from "react";
import { Heart, Sparkles } from "lucide-react";
import { useSettingsContext } from "../layout";
import { getTemplate } from "@/lib/templates";
import Toggle from "@/components/ui/Toggle";

export default function SettingsAdvancedPage() {
  const {
    inv,
    updateInv,
  } = useSettingsContext();

  if (!inv) return null;

  const tmpl = getTemplate(inv.templateId || "onyx");

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      {/* Entrance Screen (Splash) */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Ecrã de Boas-vindas (Splash)</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Mostra uma bela introdução interativa antes de abrir o convite.</p>
            </div>
          </div>
          <Toggle enabled={inv.showSplash !== false} onToggle={v => updateInv({ showSplash: v })} />
        </div>
      </div>

      {/* Effects & Animations */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Sparkles size={18} className="grad" /> Efeitos & Animações
        </h3>
        <p style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>
          ✨ <strong>Sugestão Vitana:</strong> Ative um efeito especial para dar um toque mágico e inesquecível ao vosso convite digital de casamento! Todos os efeitos estão totalmente dissolvidos/desbloqueados para si.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2rem" }}>
          <div className="field">
            <label className="label">Efeito Especial (Overlay)</label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {[
                { id: 'none', label: 'Nenhum 🚫' },
                { id: 'petals', label: 'Pétalas 🌸' },
                { id: 'confetti', label: 'Confettis 🎉' }
              ].map(e => {
                const isSelected = (inv.specialEffect || tmpl.styles.specialEffect || 'none') === e.id;
                return (
                  <button
                    key={e.id}
                    type="button"
                    className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                    style={{
                      flex: 1,
                      minWidth: "140px",
                      padding: "0.8rem",
                      fontSize: "0.85rem",
                      color: isSelected ? "white" : undefined,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.35rem"
                    }}
                    onClick={() => updateInv({ specialEffect: e.id as any })}
                  >
                    {e.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
