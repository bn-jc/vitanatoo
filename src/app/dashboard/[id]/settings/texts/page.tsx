"use client";
import React from "react";
import { Sparkles, Heart, Type, CalendarPlus } from "lucide-react";
import { useSettingsContext } from "../SettingsContext";
import Toggle from "@/components/ui/Toggle";
import { DEFAULT_CALENDAR_MESSAGE, CALENDAR_MESSAGE_PLACEHOLDERS, CALENDAR_MESSAGE_VARIANTS } from "@/lib/date-utils";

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
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Cover & Splash Screen */}
          <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
            <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>1. Capa / Tela de Entrada (Splash)</h4>
            <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Título da Abertura (Capa/Splash)</label>
                <input type="text" className="input" placeholder="Ex: Convite de Casamento" value={inv.splashIntro || ""} onChange={e => updateInv({ splashIntro: e.target.value })} />
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Título exibido na capa/envelope fechado.</span>
              </div>
              <div className="field">
                <label className="label">Botão de Entrada (Capa/Splash)</label>
                <input type="text" className="input" placeholder="Ex: Abrir Convite" value={inv.splashButton || ""} onChange={e => updateInv({ splashButton: e.target.value })} />
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Texto do botão para abrir o convite.</span>
              </div>
              <div className="field">
                <label className="label">Frase de Introdução (ex: Convidam-vos para o)</label>
                <input type="text" className="input" placeholder="Ex: Convidam vos ao" value={inv.welcomeText || ""} onChange={e => updateInv({ welcomeText: e.target.value })} />
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Frase de chamada exibida no topo da primeira página.</span>
              </div>
              <div className="field">
                <label className="label">Título Principal do Convite (ex: Casamento)</label>
                <input type="text" className="input" placeholder="Ex: Casamento" value={inv.eventTitle || ""} onChange={e => updateInv({ eventTitle: e.target.value })} />
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Cabeçalho principal em estilo cursivo na primeira página.</span>
              </div>
            </div>
          </div>

          {/* Hero Main Quote */}
          <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
            <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>2. Seção Principal (Hero)</h4>
            <div className="field" style={{ margin: 0 }}>
              <label className="label">Mensagem de Boas-vindas / Citação Principal</label>
              <textarea className="input" rows={3} style={{ borderRadius: "1rem" }} placeholder="A nossa jornada juntos..." value={inv.message || ""} onChange={e => updateInv({ message: e.target.value })} />
              <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Citação romântica ou mensagem exibida no topo do convite, logo abaixo da data e local.</span>
            </div>
          </div>

          {/* Scrollytelling Caminhos */}
          <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
            <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>3. Seção &quot;Dois Caminhos&quot; (Animação)</h4>
            <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Título da Animação</label>
                <input type="text" className="input" placeholder="Ex: Dois Caminhos, Um Destino" value={inv.coupleTitle || ""} onChange={e => updateInv({ coupleTitle: e.target.value })} />
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Título exibido na seção onde os avatares dos noivos se encontram.</span>
              </div>
              <div className="field">
                <label className="label">Subtítulo da Animação</label>
                <input type="text" className="input" placeholder="Ex: Onde o amor se une para sempre" value={inv.coupleSubtitle || ""} onChange={e => updateInv({ coupleSubtitle: e.target.value })} />
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Subtítulo romântico exibido abaixo do título da animação.</span>
              </div>
            </div>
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

      {/* Calendar message */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.5rem" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
            <CalendarPlus size={18} className="grad" /> Mensagem do Calendário
          </h3>
          {inv.calendarMessage != null && (
            <button
              type="button"
              onClick={() => updateInv({ calendarMessage: null })}
              style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}
            >
              ↺ Restaurar padrão
            </button>
          )}
        </div>
        <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginBottom: "1rem" }}>
          Texto incluído quando um convidado adiciona o casamento ao Google Calendar, Apple Calendar/iCal ou Outlook, depois de confirmar presença.
        </p>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1rem" }}>
          <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Estilo:</span>
          {CALENDAR_MESSAGE_VARIANTS.map((variant) => {
            const isActive = (inv.calendarMessage ?? DEFAULT_CALENDAR_MESSAGE) === variant.template;
            return (
              <button
                key={variant.id}
                type="button"
                title={variant.description}
                onClick={() => updateInv({ calendarMessage: variant.template })}
                style={{
                  padding: "0.4rem 0.8rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer",
                  border: isActive ? "1.5px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                  background: isActive ? "hsl(var(--p)/0.08)" : "hsl(var(--card))",
                  color: isActive ? "hsl(var(--p))" : "hsl(var(--fg))",
                  display: "flex", alignItems: "center", gap: "0.35rem",
                }}
              >
                <span>{variant.icon}</span> <span>{variant.label}</span>
              </button>
            );
          })}
        </div>
        <div className="field" style={{ margin: 0 }}>
          <textarea
            className="input"
            rows={9}
            style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
            value={inv.calendarMessage ?? DEFAULT_CALENDAR_MESSAGE}
            onChange={e => updateInv({ calendarMessage: e.target.value })}
          />
        </div>
        {!(inv.calendarMessage ?? DEFAULT_CALENDAR_MESSAGE).includes("{{link}}") && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 0.9rem", borderRadius: "0.75rem", background: "hsl(45 90% 50%/0.1)", border: "1px solid hsl(45 90% 50%/0.3)", color: "hsl(45 90% 32%)", fontSize: "0.78rem", fontWeight: 600, marginTop: "0.75rem" }}>
            💡 Este modelo fica sem {"{{link}}"} — o convidado não terá como voltar ao convite a partir do calendário.
          </div>
        )}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
          <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
          {CALENDAR_MESSAGE_PLACEHOLDERS.map(({ token, label }) => (
            <button
              key={token}
              type="button"
              className="btn btn-ghost"
              title={label}
              style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
              onClick={() => updateInv({ calendarMessage: `${inv.calendarMessage ?? DEFAULT_CALENDAR_MESSAGE} ${token}` })}
            >
              {token}
            </button>
          ))}
        </div>
        <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.75rem", lineHeight: 1.6 }}>
          {CALENDAR_MESSAGE_PLACEHOLDERS.map(p => `${p.token} — ${p.label}`).join(" · ")}. {"{{convidados}}"} e {"{{programa}}"} desaparecem automaticamente quando não há dados (ex: convite sem convidado associado, ou secção de programa desligada) — mantenha-os em linhas próprias.
        </div>
      </div>
    </div>
  );
}
