"use client";
import React from "react";
import { Droplet, RefreshCw } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import { getTemplate } from "@/lib/templates";

/** The template's colours, each one changeable (and back). */
export default function ColorSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const tmpl = getTemplate(inv.templateId || "onyx");
  const custom = Object.keys(inv.customColors || {}).length;
  const handleResetColor = (key: string) => {
    if (!inv.customColors) return;
    const nextColors = { ...inv.customColors };
    delete nextColors[key as keyof typeof nextColors];
    updateInv({ customColors: Object.keys(nextColors).length > 0 ? nextColors : undefined });
  };
  return (
    <SettingsSection id="colors" icon={<Droplet size={18} />} title="Cores" summary={custom ? `${custom} ${custom === 1 ? "cor mudada" : "cores mudadas"}` : "As cores do modelo."}>
      <div>
        <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>
          Altere as cores padrão do tema. Clique no círculo para abrir o selecionador ou escreva o código hex.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
          {[
            { key: 'primary', label: 'Cor Principal' },
            { key: 'secondary', label: 'Cor Secundária' },
            { key: 'bg', label: 'Fundo (Background)' },
            { key: 'card', label: 'Cartões/Seções' },
            { key: 'text', label: 'Texto Principal' },
            { key: 'muted', label: 'Texto Secundário' },
          ].map(c => {
            const hasCustom = !!inv.customColors?.[c.key as keyof typeof inv.customColors];
            const activeColor = inv.customColors?.[c.key as keyof typeof inv.customColors] || tmpl.colors[c.key as keyof typeof tmpl.colors] || "#ffffff";
            return (
              <div key={c.key} className="field">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                  <label className="label" style={{ margin: 0 }}>{c.label}</label>
                  {hasCustom && (
                    <button
                      type="button"
                      onClick={() => handleResetColor(c.key)}
                      style={{ border: "none", background: "none", color: "hsl(var(--error))", fontSize: "0.7rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.15rem", padding: 0 }}
                      title="Repor cor padrão"
                    >
                      <RefreshCw size={10} /> Repor
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  <div
                    style={{
                      width: "3rem", height: "3rem", borderRadius: "1rem",
                      background: activeColor,
                      border: "1px solid hsl(var(--border))", cursor: "pointer",
                      boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
                      position: "relative", flexShrink: 0,
                      overflow: "hidden"
                    }}
                    onClick={() => {
                      const el = document.getElementById(`color-${c.key}`) as HTMLInputElement | null;
                      if (el) el.click();
                    }}
                  >
                    <input
                      id={`color-${c.key}`}
                      type="color"
                      value={activeColor}
                      onChange={e => updateInv({ customColors: { ...inv.customColors, [c.key]: e.target.value } })}
                      style={{ position: "absolute", opacity: 0, inset: 0, width: "100%", height: "100%", cursor: "pointer", scale: "2" }}
                    />
                  </div>
                  <input
                    type="text"
                    className="input"
                    style={{ paddingLeft: "1.25rem", flex: 1 }}
                    value={inv.customColors?.[c.key as keyof typeof inv.customColors] || ""}
                    onChange={e => updateInv({ customColors: { ...inv.customColors, [c.key]: e.target.value } })}
                    placeholder={tmpl.colors[c.key as keyof typeof tmpl.colors]}
                  />
                </div>
              </div>
            );
          })}
        </div>
        {inv.customColors && Object.keys(inv.customColors).length > 0 && (
          <button type="button" className="btn btn-ghost" style={{ marginTop: "1.5rem", color: "hsl(var(--error))", fontSize: "0.85rem", fontWeight: 700 }} onClick={() => updateInv({ customColors: undefined })}>
            Repor Todas as Cores Padrão
          </button>
        )}
      </div>
    </SettingsSection>
  );
}
