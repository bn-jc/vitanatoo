"use client";
import React from "react";
import { Palette, Type, Layout, Heart, Sparkles } from "lucide-react";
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
      {/* Colors Overrides */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Palette size={18} className="grad" /> Cores Personalizadas
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
          {[
            { key: 'primary', label: 'Cor Principal' },
            { key: 'secondary', label: 'Cor Secundária' },
            { key: 'bg', label: 'Fundo (Background)' },
            { key: 'card', label: 'Cartões/Seções' },
            { key: 'text', label: 'Texto Principal' },
            { key: 'muted', label: 'Texto Secundário' },
          ].map(c => (
            <div key={c.key} className="field">
              <label className="label">{c.label}</label>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <div
                  style={{
                    width: "3rem", height: "3rem", borderRadius: "1rem",
                    background: inv.customColors?.[c.key as keyof typeof inv.customColors] || tmpl.colors[c.key as keyof typeof tmpl.colors] || "#ffffff",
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
                    value={inv.customColors?.[c.key as keyof typeof inv.customColors] || tmpl.colors[c.key as keyof typeof tmpl.colors] || "#ffffff"}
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
          ))}
        </div>
        {inv.customColors && Object.keys(inv.customColors).length > 0 && (
          <button type="button" className="btn btn-ghost" style={{ marginTop: "1.5rem", color: "hsl(var(--error))" }} onClick={() => updateInv({ customColors: undefined })}>
            Limpar Cores Personalizadas
          </button>
        )}
      </div>

      {/* Typography */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Type size={18} className="grad" /> Tipografia
        </h3>
        <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field">
            <label className="label">Fonte de Título</label>
            <select
              className="input input-plain"
              value={inv.customFonts?.heading || ""}
              onChange={e => updateInv({ customFonts: { ...inv.customFonts, heading: e.target.value } })}
            >
              <option value="">Padrão do Template ({tmpl.fonts.heading})</option>
              <option value="Playfair Display">Playfair Display (Serif)</option>
              <option value="Outfit">Outfit (Sans)</option>
              <option value="Montserrat">Montserrat</option>
              <option value="Cormorant Garamond">Cormorant Garamond</option>
              <option value="Dancing Script">Dancing Script (Script)</option>
            </select>
          </div>
          <div className="field">
            <label className="label">Fonte de Corpo</label>
            <select
              className="input input-plain"
              value={inv.customFonts?.body || ""}
              onChange={e => updateInv({ customFonts: { ...inv.customFonts, body: e.target.value } })}
            >
              <option value="">Padrão do Template ({tmpl.fonts.body})</option>
              <option value="Outfit">Outfit</option>
              <option value="Inter">Inter</option>
              <option value="Roboto">Roboto</option>
              <option value="Open Sans">Open Sans</option>
            </select>
          </div>
        </div>
      </div>

      {/* Layout & Style Overrides */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Layout size={18} className="grad" /> Layout & Bordas
        </h3>
        <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Formato das Fotos do Casal</label>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {[
                { id: 'arch', label: 'Arco' },
                { id: 'diamond', label: 'Diamante' },
                { id: 'circle', label: 'Circular' },
                { id: 'square', label: 'Quadrado' },
                { id: 'squircle', label: 'Squircle' },
                { id: 'polaroid', label: 'Polaroid' },
                { id: 'heart', label: 'Coração' }
              ].map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateInv({ photoShape: s.id as any })}
                  className={`btn ${(inv.photoShape || tmpl.styles.photoShape) === s.id ? "btn-primary" : "btn-ghost"}`}
                  style={{ padding: "0.5rem 1.25rem", fontSize: "0.85rem", color: (inv.photoShape || tmpl.styles.photoShape) === s.id ? "white" : undefined }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="label">Estrutura da Página</label>
            <div className="button-options-row" style={{ display: "flex", gap: "0.5rem" }}>
              {[
                { id: 'centered', label: 'Centrado' },
                { id: 'magazine', label: 'Revista' }
              ].map(l => (
                <button
                  key={l.id}
                  type="button"
                  className={`btn ${(inv.layout || tmpl.styles.layout) === l.id ? "btn-primary" : "btn-ghost"}`}
                  style={{ flex: 1, padding: "0.6rem", fontSize: "0.85rem", color: (inv.layout || tmpl.styles.layout) === l.id ? "white" : undefined }}
                  onClick={() => updateInv({ layout: l.id as any })}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="label">Estilo de Moldura</label>
            <div className="button-options-row" style={{ display: "flex", gap: "0.5rem" }}>
              {[
                { id: 'none', label: 'Nenhum' },
                { id: 'thin', label: 'Fina' },
                { id: 'ornate', label: 'Ornada' }
              ].map(b => (
                <button
                  key={b.id}
                  type="button"
                  className={`btn ${(inv.borderStyle || tmpl.styles.borderStyle) === b.id ? "btn-primary" : "btn-ghost"}`}
                  style={{ flex: 1, padding: "0.6rem", fontSize: "0.85rem", color: (inv.borderStyle || tmpl.styles.borderStyle) === b.id ? "white" : undefined }}
                  onClick={() => updateInv({ borderStyle: b.id as any })}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Entrance Screen (Splash) */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Ecrã de Boas-vindas (Splash)</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Mostra uma bela introdução interativa antes de abrir o convite.</p>
            </div>
          </div>
          <Toggle enabled={inv.showSplash !== false} onToggle={v => updateInv({ showSplash: v })} />
        </div>
        {inv.showSplash !== false && (
          <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
            <div className="field">
              <label className="label">Estilo da Entrada</label>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {[
                  { id: 'envelope', label: 'Envelope Animado ✉️' },
                  { id: 'clean', label: 'Entrada Limpa ✨' },
                  { id: 'hero', label: 'Capa de Foto 📸' },
                  { id: 'gatefold', label: 'Portas Deslizantes 🚪' }
                ].map(e => {
                  const isSelected = (inv.splashStyle || 'envelope') === e.id;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                      style={{
                        flex: 1,
                        minWidth: "150px",
                        padding: "0.8rem",
                        fontSize: "0.85rem",
                        color: isSelected ? "white" : undefined,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.35rem"
                      }}
                      onClick={() => updateInv({ splashStyle: e.id as any })}
                    >
                      {e.label}
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                Escolha se prefere a animação de envelope de cera ou uma entrada limpa e minimalista com tipografia elegante.
              </p>
            </div>

            <div className="field">
              <label className="label">Efeito Sonoro da Abertura</label>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {[
                  { id: 'default', label: 'Padrão do Estilo ⚙️' },
                  { id: 'chime', label: 'Sinos de Cristal 🔔' },
                  { id: 'open', label: 'Papel Deslizante ✉️' },
                  { id: 'none', label: 'Sem Som 🔇' }
                ].map(s => {
                  const isSelected = (inv.splashSound || 'default') === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                      style={{
                        flex: 1,
                        minWidth: "150px",
                        padding: "0.8rem",
                        fontSize: "0.85rem",
                        color: isSelected ? "white" : undefined,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.35rem"
                      }}
                      onClick={() => updateInv({ splashSound: s.id as any })}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                Defina o efeito sonoro tocado assim que o convidado abre a tela de boas-vindas do convite.
              </p>
            </div>
          </div>
        )}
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
                { id: 'bubbles', label: 'Bolhas 🫧' },
                { id: 'confetti', label: 'Confettis 🎉' },
                { id: 'stars', label: 'Estrelas ✨' },
                { id: 'hearts', label: 'Corações 💕' }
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
