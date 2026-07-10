"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { 
  Settings, Palette, ChevronDown, ChevronUp, Sparkles, Heart, Type, Gift, Plus, Trash2, Check, MapPin,
  ArrowLeft, Save, Loader2, ExternalLink as ExtLink, Smartphone, EyeOff, Eye
} from "lucide-react";
import { useSettingsContext } from "./layout";
import { getTemplate } from "@/lib/templates";
import { useToast } from "@/components/ui/Toast";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Toggle from "@/components/ui/Toggle";
import SectionToggle from "@/components/dashboard/SectionToggle";
import type { RegistryItem, RegistryAccount } from "@/lib/invitations";

const MOZ_BANKS = ['BIM', 'Standard Bank', 'BCI', 'Socremo', 'FNB', 'Moza Banco', 'Absa', 'Nedbank', 'Access Bank'];

export default function SettingsGeralPage() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const {
    inv,
    updateInv,
    brideNameError,
    groomNameError,
    dateError,
    brideMotherError,
    brideFatherError,
    groomMotherError,
    groomFatherError,
    setConfirmModal,
    showPreview,
    setShowPreview,
    isDirty,
    autoSaveStatus,
    handleSave,
    loading,
    saveMsg
  } = useSettingsContext();

  const { success, error: toastError } = useToast();
  const [showRsvpOptions, setShowRsvpOptions] = useState(false);
  const [showTextOptions, setShowTextOptions] = useState(false);
  const [customBanks, setCustomBanks] = useState<Record<string, boolean>>({});

  if (!inv) return null;

  const tmpl = getTemplate(inv.templateId || "onyx");

  const removeRegistryAccount = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Conta Bancária",
      description: "Tem a certeza que deseja remover esta conta para presentes?",
      onConfirm: () => {
        const next = inv.registryAccounts.filter((_, idx) => idx !== i);
        updateInv({ registryAccounts: next });
      }
    });
  };

  const removeRegistryItem = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Item de Presente",
      description: "Tem a certeza que deseja remover este item da lista de presentes?",
      onConfirm: () => {
        const next = inv.registryItems.filter((_, idx) => idx !== i);
        updateInv({ registryItems: next });
      }
    });
  };

  const handleUnclaimItem = async (i: number) => {
    const item = inv.registryItems[i];
    if (!item) return;
    setConfirmModal({
      show: true,
      title: "Anular Reserva?",
      description: `Tem a certeza que deseja anular a reserva do item "${item.name}"? O item voltará a ficar disponível para outros convidados.`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/invitations/${inv.id}/registry/claim`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ itemId: item.id, action: "unclaim" })
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            toastError(data.error || "Erro ao anular reserva.");
            return;
          }
          const next = inv.registryItems.map((it, idx) => {
            if (idx !== i) return it;
            const { claimed, claimedBy, ...rest } = it as any;
            return rest;
          });
          updateInv({ registryItems: next });
          success("Reserva anulada com sucesso!");
        } catch {
          toastError("Erro ao anular reserva.");
        }
      }
    });
  };

  return (
    <div className={`${!showPreview ? "preview-collapsed" : ""}`} style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile" style={{ textDecoration: "none" }}>
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
          </div>
          
          <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
            Configurações - Geral
          </h2>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              type="button"
              className="icon-btn hide-mobile"
              title={showPreview ? "Ocultar antevisão" : "Mostrar antevisão"}
              aria-label={showPreview ? "Ocultar antevisão" : "Mostrar antevisão"}
              onClick={() => {
                const next = !showPreview;
                setShowPreview(next);
                localStorage.setItem("settingsShowPreview", String(next));
              }}
            >
              {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <button
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
              <ExtLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
            <button
              className={`btn btn-primary ${isDirty ? "btn-dirty" : ""}`}
              style={{ padding: "0.5rem 1.5rem", fontSize: "0.875rem", color: "white" }}
              onClick={handleSave}
              disabled={loading || autoSaveStatus === "saving"}
            >
              {autoSaveStatus === "saving" || loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span style={{ marginLeft: 6 }}>A guardar...</span>
                </>
              ) : autoSaveStatus === "saved" || saveMsg ? (
                <>
                  <Check size={16} />
                  <span style={{ marginLeft: 6 }}>Guardado!</span>
                </>
              ) : isDirty ? (
                <>
                  <Save size={16} />
                  <span style={{ marginLeft: 6 }}>Guardar *</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span style={{ marginLeft: 6 }}>Guardado</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: "1280px" }}>
        
        {/* Segmented Control Tabs Switcher */}
        <div className="segmented-control">
          {[
            { name: "Geral", label: "Geral", icon: <Settings size={16} />, path: `/dashboard/${id}/settings` },
            { name: "Design", label: "Design", icon: <Palette size={16} />, path: `/dashboard/${id}/settings/media` },
            { name: "Funcionalidades", label: "Funcionalidades", icon: <Sparkles size={16} />, path: `/dashboard/${id}/settings/sections` }
          ].map(tab => (
            <Link
              key={tab.name}
              href={tab.path}
              className={`segmented-item ${pathname === tab.path ? "active" : ""}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </Link>
          ))}
        </div>

        <div className="settings-layout-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "2rem" }}>
          {/* Left Column: Forms */}
          <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
            <div style={{ display: "grid", gap: "2rem" }}>
      {/* 1. Informações Básicas */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Settings size={18} className="grad" /> Informações Básicas
        </h3>
        <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Título do Convite (Gestão e Aba do Navegador)</label>
            <input type="text" className="input" value={inv.title || ""} onChange={e => updateInv({ title: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">Nome da Noiva</label>
            <input type="text" className="input" placeholder="Ex: Maria" value={inv.brideName || ""} onChange={e => updateInv({ brideName: e.target.value })} />
            {brideNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideNameError}</div>}
          </div>
          <div className="field">
            <label className="label">Nome do Noivo</label>
            <input type="text" className="input" placeholder="Ex: João" value={inv.groomName || ""} onChange={e => updateInv({ groomName: e.target.value })} />
            {groomNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomNameError}</div>}
          </div>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Template Activo</label>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})` }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{tmpl.name}</div>
                  <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>Estilo: {tmpl.category}</div>
                </div>
              </div>
              <Link href={`/templates?invId=${inv.id}`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "hsl(var(--p))", textDecoration: "none" }}>
                <Palette size={14} style={{ marginRight: 6 }} /> Alterar Template
              </Link>
            </div>
          </div>
          <div className="field">
            <label className="label">
              Data do Casamento
              {inv.isPaid && inv.eventDate && (
                <span style={{ marginLeft: "0.5rem", fontSize: "0.7rem", fontWeight: 700, color: "hsl(145 60% 45%)", background: "hsl(145 60% 45%/0.1)", padding: "0.1rem 0.45rem", borderRadius: "999px", verticalAlign: "middle" }}
                  title="A data não pode ser alterada após a ativação do convite.">
                  🔒 Bloqueada
                </span>
              )}
            </label>
            <input
              type="date"
              className="input"
              value={inv.eventDate?.split('T')[0] || ""}
              onChange={e => updateInv({ eventDate: e.target.value })}
              readOnly={!!(inv.isPaid && inv.eventDate)}
              style={inv.isPaid && inv.eventDate ? { opacity: 0.6, cursor: "not-allowed" } : {}}
            />
            {dateError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {dateError}</div>}
          </div>
          <div className="field">
            <label className="label">Local do Casamento</label>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", position: "relative" }}>
              <MapPin size={16} style={{ position: "absolute", left: "0.85rem", color: "hsl(var(--fg2))" }} />
              <input type="text" className="input" style={{ paddingLeft: "2.25rem" }} placeholder="Ex: Salão Nobre, Maputo" value={inv.location || ""} onChange={e => updateInv({ location: e.target.value })} />
            </div>
          </div>

          {/* RSVP advanced options toggle */}
          <div style={{ gridColumn: "1 / -1" }}>
            <button
              type="button"
              onClick={() => setShowRsvpOptions(o => !o)}
              style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "none", border: "none", color: "hsl(var(--fg2))", fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", padding: "0.25rem 0" }}
            >
              {showRsvpOptions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              Opções avançadas de RSVP
            </button>
            {showRsvpOptions && (
              <div style={{ marginTop: "0.75rem" }}>
                <label className="label">Prazo Limite de RSVP (Opcional)</label>
                <input type="date" className="input" value={inv.rsvpDeadlineDate?.split('T')[0] || ""} onChange={e => updateInv({ rsvpDeadlineDate: e.target.value })} />
                <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem" }}>
                  Após esta data, os convidados não poderão confirmar a presença. Se vazio, o padrão é 7 dias antes do casamento.
                </p>
              </div>
            )}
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
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Mensagem de Boas-vindas (Citação no Topo/Hero)</label>
            <textarea className="input" rows={4} style={{ borderRadius: "1rem" }} value={inv.message || ""} onChange={e => updateInv({ message: e.target.value })} />
          </div>
        </div>
      </div>

      {/* 2. Textos e Abertura (Collapsible) */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
            <Sparkles size={18} className="grad" /> Textos & Tela de Abertura
          </h3>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: "0.5rem" }}
            onClick={() => setShowTextOptions(o => !o)}
          >
            {showTextOptions ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>

        {showTextOptions && (
          <div style={{ display: "grid", gap: "1.5rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem", marginTop: "1.5rem" }}>
            {/* Cover & Splash Screen */}
            <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
              <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>1. Capa / Tela de Entrada (Splash)</h4>
              <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
                <div className="field">
                  <label className="label">Título da Abertura (Capa/Splash) 🖼️</label>
                  <input type="text" className="input" placeholder="Ex: Convite de Casamento" value={inv.splashIntro || ""} onChange={e => updateInv({ splashIntro: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">Botão de Entrada 🖼️</label>
                  <input type="text" className="input" placeholder="Ex: Abrir Convite" value={inv.splashButton || ""} onChange={e => updateInv({ splashButton: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">Frase de Introdução 🖼️</label>
                  <input type="text" className="input" placeholder="Ex: Convidam vos ao" value={inv.welcomeText || ""} onChange={e => updateInv({ welcomeText: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">Título Principal do Convite 🖼️</label>
                  <input type="text" className="input" placeholder="Ex: Casamento" value={inv.eventTitle || ""} onChange={e => updateInv({ eventTitle: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Scrollytelling Caminhos */}
            <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
              <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>2. Seção "Dois Caminhos" (Animação)</h4>
              <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
                <div className="field">
                  <label className="label">Título da Animação</label>
                  <input type="text" className="input" placeholder="Ex: Dois Caminhos, Um Destino" value={inv.coupleTitle || ""} onChange={e => updateInv({ coupleTitle: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">Subtítulo da Animação</label>
                  <input type="text" className="input" placeholder="Ex: Onde o amor se une para sempre" value={inv.coupleSubtitle || ""} onChange={e => updateInv({ coupleSubtitle: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Parents Blessing text */}
            <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
              <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>3. Bênção dos Pais</h4>
              <div className="field" style={{ margin: 0 }}>
                <label className="label">Título da Bênção</label>
                <input type="text" className="input" placeholder="Ex: Com a bênção de Deus" value={inv.parentsText || ""} onChange={e => updateInv({ parentsText: e.target.value })} />
              </div>
            </div>

            {/* Sections Custom Headings */}
            <div style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1.25rem", border: "1px solid hsl(var(--border))" }}>
              <h4 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>4. Títulos das Seções</h4>
              <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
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
        )}
      </div>

      {/* 3. Lista de Presentes */}
      <div style={{ display: "grid", gap: "1.5rem" }}>
        <SectionToggle
          icon={<Gift size={20} />}
          title="Lista de Presentes"
          desc="Ative para mostrar a lista de presentes e contas de contribuição bancária ou carteiras digitais."
          enabled={!!inv.showRegistry}
          onToggle={v => updateInv({ showRegistry: v })}
        />

        {inv.showRegistry && (
          <>
            {/* Termómetro do Lar */}
            {(() => {
              const totalItems = inv.registryItems?.length || 0;
              const claimedCount = inv.registryItems?.filter(item => item.claimed).length || 0;
              const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;

              const getHouseMessage = (rate: number) => {
                if (totalItems === 0) return "Adicione itens à sua lista de presentes para os seus convidados poderem escolher! 🎁";
                if (rate === 0) return "A vossa casa nova está à espera das primeiras mobílias! 🏠";
                if (rate < 30) return "Alguns presentes a caminho! A cozinha já está a ficar equipada. 🍳";
                if (rate < 60) return "Mais de metade dos presentes reservados! A vossa casa já tem muito conforto! 🛋️";
                if (rate < 90) return "A vossa casa nova está quase totalmente decorada! Falta muito pouco! 📺";
                return "Lar doce lar totalmente equipado! Prontos para começar esta nova vida! 🏡✨";
              };

              return (
                <div style={{
                  background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
                  backdropFilter: "blur(24px)",
                  WebkitBackdropFilter: "blur(24px)",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "1.5rem",
                  padding: "1.5rem 2rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "2rem",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.03)",
                  flexWrap: "wrap",
                }}>
                  {/* Interactive House SVG */}
                  <div style={{ position: "relative", width: "90px", height: "90px", flexShrink: 0, margin: "0 auto" }}>
                    <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%" }}>
                      <path
                        d="M10,45 L50,10 L90,45 L80,45 L80,90 L20,90 L20,45 Z"
                        fill="none"
                        stroke="hsl(var(--border))"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="42" y="68" width="16" height="22" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                      <rect x="30" y="42" width="12" height="12" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                      <rect x="58" y="42" width="12" height="12" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                      <g clipPath="url(#house-clip-geral)">
                        <rect
                          x="0"
                          y={100 - (claimRate * 0.9)}
                          width="100"
                          height="100"
                          fill="url(#house-gold-gradient-geral)"
                          style={{ transition: "y 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
                        />
                      </g>
                      <defs>
                        <clipPath id="house-clip-geral">
                          <path d="M10,45 L50,10 L90,45 L80,45 L80,90 L20,90 L20,45 Z" />
                        </clipPath>
                        <linearGradient id="house-gold-gradient-geral" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fbbf24" />
                          <stop offset="100%" stopColor="#b45309" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div style={{
                      position: "absolute",
                      bottom: "0px",
                      right: "-10px",
                      background: "hsl(var(--p))",
                      color: "white",
                      padding: "0.2rem 0.45rem",
                      borderRadius: "0.5rem",
                      fontSize: "0.7rem",
                      fontWeight: 800,
                      boxShadow: "0 4px 10px hsl(var(--p)/0.2)"
                    }}>
                      {claimRate}%
                    </div>
                  </div>

                  <div style={{ flex: 1, minWidth: "250px" }}>
                    <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "hsl(var(--p))", letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
                      Termómetro do Lar 🏡
                    </span>
                    <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                      {claimedCount} de {totalItems} Presentes Reservados
                    </h4>
                    <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, marginTop: "0.5rem" }}>
                      {getHouseMessage(claimRate)}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Accounts */}
            <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "0.75rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: 0 }}>Canais para Presente em Dinheiro</h3>
                <button type="button" className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
                  const newAcc: RegistryAccount = { id: Math.random().toString(), type: 'MPESA', accountHolder: '', accountNumber: '' };
                  updateInv({ registryAccounts: [...(inv.registryAccounts || []), newAcc] });
                }}>
                  <Plus size={14} /> <span className="hide-mobile">Adicionar Conta / Número</span>
                </button>
              </div>
              <div style={{ display: "grid", gap: "1.25rem" }}>
                {(inv.registryAccounts || []).map((acc, i) => {
                  const isCustom = customBanks[acc.id] || (acc.bankName && !MOZ_BANKS.includes(acc.bankName));
                  const selectValue = isCustom ? 'OUTRO' : (acc.bankName || '');
                  return (
                    <div key={acc.id} className={`registry-account-grid ${acc.type === 'IBAN' ? 'has-bank' : ''}`} style={{ display: "grid", gap: "1rem", padding: "1.25rem", background: "hsl(var(--bg))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem" }}>
                      <div className="field">
                        <label className="label">Tipo de Conta</label>
                        <select className="input input-plain" value={acc.type} onChange={e => {
                          const next = [...inv.registryAccounts];
                          next[i].type = e.target.value as any;
                          updateInv({ registryAccounts: next });
                        }}>
                          <option value="MPESA">M-Pesa</option>
                          <option value="EMOLA">e-Mola</option>
                          <option value="MKESH">M-Kesh</option>
                          <option value="IBAN">Conta Bancária (NIB/IBAN)</option>
                          <option value="OTHER">Outro</option>
                        </select>
                      </div>
                      {acc.type === 'IBAN' && (
                        <div className="field">
                          <label className="label">Banco</label>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            <select
                              className="input input-plain"
                              value={selectValue}
                              onChange={e => {
                                const val = e.target.value;
                                const next = [...inv.registryAccounts];
                                if (val === 'OUTRO') {
                                  setCustomBanks(prev => ({ ...prev, [acc.id]: true }));
                                  next[i].bankName = '';
                                } else {
                                  setCustomBanks(prev => ({ ...prev, [acc.id]: false }));
                                  next[i].bankName = val;
                                }
                                updateInv({ registryAccounts: next });
                              }}
                            >
                              <option value="">Selecionar Banco...</option>
                              {MOZ_BANKS.map(b => (
                                <option key={b} value={b}>{b}</option>
                              ))}
                              <option value="OUTRO">Outro (especificar)</option>
                            </select>
                            {isCustom && (
                              <input
                                type="text"
                                className="input input-plain"
                                placeholder="Nome do Banco"
                                value={acc.bankName || ''}
                                onChange={e => {
                                  const next = [...inv.registryAccounts];
                                  next[i].bankName = e.target.value;
                                  updateInv({ registryAccounts: next });
                                }}
                              />
                            )}
                          </div>
                        </div>
                      )}
                      <div className="field">
                        <label className="label">Nome do Titular</label>
                        <input type="text" className="input input-plain" placeholder="Nome na conta" value={acc.accountHolder} onChange={e => {
                          const next = [...inv.registryAccounts];
                          next[i].accountHolder = e.target.value;
                          updateInv({ registryAccounts: next });
                        }} />
                      </div>
                      <div className="field">
                        <label className="label">Número de Conta / Telemóvel</label>
                        <input type="text" className="input input-plain" placeholder="Número da conta ou carteira" value={acc.accountNumber} onChange={e => {
                          const next = [...inv.registryAccounts];
                          next[i].accountNumber = e.target.value;
                          updateInv({ registryAccounts: next });
                        }} />
                      </div>
                      <button type="button" className="btn btn-ghost" onClick={() => removeRegistryAccount(i)} style={{ color: "hsl(var(--error))", alignSelf: "flex-end" }}><Trash2 size={16} /> Remover</button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Items */}
            <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "0.75rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: 0 }}>Lista de Presentes Desejados</h3>
                <button type="button" className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
                  const newItem: RegistryItem = { id: Math.random().toString(), name: '' };
                  updateInv({ registryItems: [...(inv.registryItems || []), newItem] });
                }}>
                  <Plus size={14} /> <span className="hide-mobile">Adicionar Presente</span>
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
                {(inv.registryItems || []).map((item, i) => (
                  <div key={item.id} style={{ background: "hsl(var(--card2))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", justifyContent: "space-between", border: "1px solid hsl(var(--border))" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                      <div className="field">
                        <label className="label">Nome do Artigo</label>
                        <input type="text" className="input input-plain" placeholder="Ex: Microondas" value={item.name} onChange={e => {
                          const next = [...inv.registryItems];
                          next[i].name = e.target.value;
                          updateInv({ registryItems: next });
                        }} />
                      </div>
                      <div className="field">
                        <label className="label">Link de Loja (Opcional)</label>
                        <input type="text" className="input input-plain" placeholder="https://loja.com/artigo" value={item.link || ""} onChange={e => {
                          const next = [...inv.registryItems];
                          next[i].link = e.target.value;
                          updateInv({ registryItems: next });
                        }} />
                      </div>
                      {item.claimed && (
                        <div style={{
                          background: "hsl(145 60% 50% / 0.08)",
                          border: "1px solid hsl(145 60% 50% / 0.15)",
                          borderRadius: "1rem",
                          padding: "1rem",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.5rem"
                        }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "hsl(145 60% 40%)", fontWeight: 700, fontSize: "0.85rem" }}>
                            <Check size={16} /> Reservado
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg))" }}>
                            Por: <strong>{item.claimedBy || "Convidado Anónimo"}</strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUnclaimItem(i)}
                            style={{
                              marginTop: "0.25rem",
                              padding: "0.4rem 0.8rem",
                              borderRadius: "0.5rem",
                              background: "hsl(var(--bg))",
                              border: "1px solid hsl(var(--border))",
                              color: "hsl(var(--fg2))",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              alignSelf: "flex-start"
                            }}
                          >
                            Anular Reserva
                          </button>
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={() => removeRegistryItem(i)} className="btn btn-ghost" style={{ color: "hsl(var(--error))", alignSelf: "flex-end" }}><Trash2 size={16} /> Remover</button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
            </div>
          </div>
        </div>

          {/* Right Column: Device Simulator (Sticky) */}
          <div className="simulator-column" style={{ position: "sticky", top: "5.5rem", height: "calc(100vh - 8rem)", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0, fontWeight: 700, fontSize: "0.85rem", color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <Smartphone size={14} /> Antevisão do Convite
              </h4>
              <button
                type="button"
                onClick={() => {
                  const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
                  if (iframe) iframe.src = iframe.src;
                }}
                className="btn btn-ghost"
                style={{ padding: "0.35rem 0.75rem", fontSize: "0.72rem", borderRadius: "999px", fontWeight: 700 }}
              >
                Atualizar Preview
              </button>
            </div>

            {/* Mobile Phone Mockup */}
            <div style={{
              flex: 1,
              background: "hsl(var(--card))",
              border: "10px solid #1a1a1a",
              borderRadius: "2rem",
              boxShadow: "0 20px 40px -10px rgba(0,0,0,0.5), 0 0 0 1px hsl(var(--border))",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              position: "relative",
              minHeight: "450px",
              maxHeight: "680px",
              aspectRatio: "9/18"
            }}>
              {/* Speaker Notch */}
              <div style={{
                position: "absolute",
                top: 0,
                left: "50%",
                transform: "translateX(-50%)",
                width: "90px",
                height: "14px",
                background: "#1a1a1a",
                borderBottomLeftRadius: "0.75rem",
                borderBottomRightRadius: "0.75rem",
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.25rem"
              }}>
                <div style={{ width: "24px", height: "2px", background: "#333", borderRadius: "1px" }} />
                <div style={{ width: "4px", height: "4px", background: "#222", borderRadius: "50%" }} />
              </div>

              {/* Iframe */}
              <iframe
                id="preview-iframe"
                src={`/invite/${inv.id}`}
                style={{
                  width: "100%",
                  height: "100%",
                  border: "none",
                  background: "hsl(var(--bg))"
                }}
              />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
