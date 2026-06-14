"use client";
import React from "react";
import { Sparkles, Heart, Type } from "lucide-react";
import { useSettingsContext } from "../layout";
import Toggle from "@/components/ui/Toggle";

export default function SettingsTextsPage() {
  const {
    inv,
    updateInv,
    brideMotherError,
    brideFatherError,
    groomMotherError,
    groomFatherError,
  } = useSettingsContext();

  if (!inv) return null;

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      {/* Introduction & Splash */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Sparkles size={18} className="grad" /> Tela de Abertura & Introdução
        </h3>
        <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field">
            <label className="label">Título da Abertura (Splash)</label>
            <input type="text" className="input" placeholder="Ex: Convite de Casamento" value={inv.splashIntro || ""} onChange={e => updateInv({ splashIntro: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Botão de Entrada (Splash)</label>
            <input type="text" className="input" placeholder="Ex: Abrir Convite" value={inv.splashButton || ""} onChange={e => updateInv({ splashButton: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Frase de Boas-vindas</label>
            <input type="text" className="input" placeholder="Ex: Convidam vos ao" value={inv.welcomeText || ""} onChange={e => updateInv({ welcomeText: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título do Evento</label>
            <input type="text" className="input" placeholder="Ex: Casamento" value={inv.eventTitle || ""} onChange={e => updateInv({ eventTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título da Animação (Caminhos)</label>
            <input type="text" className="input" placeholder="Ex: Dois Caminhos, Um Destino" value={inv.coupleTitle || ""} onChange={e => updateInv({ coupleTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Subtítulo da Animação (Caminhos)</label>
            <input type="text" className="input" placeholder="Ex: Onde o amor se une para sempre" value={inv.coupleSubtitle || ""} onChange={e => updateInv({ coupleSubtitle: e.target.value })} />
          </div>
        </div>
      </div>

      {/* Parents Blessing */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Bênção & Pais dos Noivos</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Exibe a bênção e o nome dos pais dos noivos no início.</p>
            </div>
          </div>
          <Toggle enabled={inv.showParents !== false} onToggle={v => updateInv({ showParents: v })} />
        </div>
        {inv.showParents !== false && (
          <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
            <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
              <div className="field" style={{ gridColumn: "1/-1" }}>
                <label className="label">Título da Bênção</label>
                <input type="text" className="input" placeholder="Ex: Com a bênção de Deus" value={inv.parentsText || ""} onChange={e => updateInv({ parentsText: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Mãe da Noiva</label>
                <input type="text" className="input" placeholder="Ex: Maria Silva" value={inv.brideMother || ""} onChange={e => updateInv({ brideMother: e.target.value })} />
                {brideMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideMotherError}</div>}
              </div>
              <div className="field">
                <label className="label">Pai da Noiva</label>
                <input type="text" className="input" placeholder="Ex: José Silva" value={inv.brideFather || ""} onChange={e => updateInv({ brideFather: e.target.value })} />
                {brideFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideFatherError}</div>}
              </div>
              <div className="field">
                <label className="label">Mãe do Noivo</label>
                <input type="text" className="input" placeholder="Ex: Ana Santos" value={inv.groomMother || ""} onChange={e => updateInv({ groomMother: e.target.value })} />
                {groomMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomMotherError}</div>}
              </div>
              <div className="field">
                <label className="label">Pai do Noivo</label>
                <input type="text" className="input" placeholder="Ex: António Santos" value={inv.groomFather || ""} onChange={e => updateInv({ groomFather: e.target.value })} />
                {groomFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomFatherError}</div>}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sections Custom Headings */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Type size={18} className="grad" /> Títulos das Seções do Convite
        </h3>
        <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field">
            <label className="label">Título: Nossa História</label>
            <input type="text" className="input" placeholder="Ex: Nossa História" value={inv.storyTitle || ""} onChange={e => updateInv({ storyTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título: Programa do Dia</label>
            <input type="text" className="input" placeholder="Ex: Programa do Dia" value={inv.programTitle || ""} onChange={e => updateInv({ programTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título: Galeria de Fotos</label>
            <input type="text" className="input" placeholder="Ex: Galeria de Fotos" value={inv.galleryTitle || ""} onChange={e => updateInv({ galleryTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título: Felicitações</label>
            <input type="text" className="input" placeholder="Ex: Felicitações" value={inv.messagesTitle || ""} onChange={e => updateInv({ messagesTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título: Confirmar Presença (RSVP)</label>
            <input type="text" className="input" placeholder="Ex: Confirmar Presença" value={inv.rsvpTitle || ""} onChange={e => updateInv({ rsvpTitle: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Título: Seção de Mesas</label>
            <input type="text" className="input" placeholder="Ex: Mapa de Mesas" value={inv.seatingTitle || ""} onChange={e => updateInv({ seatingTitle: e.target.value })} />
          </div>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Título: Lista de Presentes</label>
            <input type="text" className="input" placeholder="Ex: Lista de Presentes" value={inv.registryTitle || ""} onChange={e => updateInv({ registryTitle: e.target.value })} />
          </div>
        </div>
      </div>
    </div>
  );
}
