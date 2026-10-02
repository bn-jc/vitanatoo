"use client";
import React, { useState } from "react";
import Link from "next/link";
import {
  Settings, Palette, ChevronDown, ChevronUp, MapPin,
} from "lucide-react";
import { useSettingsContext } from "./SettingsContext";
import { getTemplate } from "@/lib/templates";
import Toggle from "@/components/ui/Toggle";
import RsvpCardPicker from "@/components/dashboard/settings/RsvpCardPicker";
import NameOrderPicker from "@/components/dashboard/settings/NameOrderPicker";
import { SHARE_TITLE_MAX_LENGTH, inviteTitle } from "@/lib/couple-names";

export default function SettingsGeralPage() {
  const {
    inv,
    updateInv,
    brideNameError,
    groomNameError,
    brideMotherError,
    brideFatherError,
    groomMotherError,
    groomFatherError,
  } = useSettingsContext();

  const [showRsvpOptions, setShowRsvpOptions] = useState(false);

  if (!inv) return null;

  const tmpl = getTemplate(inv.templateId || "onyx");

  return (
            <div style={{ display: "grid", gap: "2rem" }}>
      {/* 1. Informações Básicas */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Settings size={18} className="grad" /> Informações Básicas
        </h3>
        <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Título do Convite (Gestão)</label>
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
            <NameOrderPicker inv={inv} updateInv={updateInv} />
          </div>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label" htmlFor="share-title">Título da partilha</label>
            <input
              id="share-title"
              type="text"
              className="input"
              maxLength={SHARE_TITLE_MAX_LENGTH}
              placeholder={inviteTitle({ ...inv, shareTitle: null })}
              value={inv.shareTitle || ""}
              onChange={e => updateInv({ shareTitle: e.target.value })}
            />
            <p style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.35rem" }}>
              O título que aparece no separador do navegador e na pré-visualização do link no WhatsApp (ex: &quot;Casamento de Luy &amp; Ben&quot;). Deixem vazio para usar o título acima, em cinzento.
            </p>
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
            <label className="label">Data do Casamento</label>
            <input
              type="date"
              className="input"
              value={inv.eventDate?.split('T')[0] || ""}
              onChange={e => updateInv({ eventDate: e.target.value })}
            />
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
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid hsl(var(--border))" }}>
                  <div style={{ paddingRight: "1rem" }}>
                    <label className="label" style={{ marginBottom: "0.2rem" }}>Notificar convidados por WhatsApp</label>
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                      Envia automaticamente uma mensagem de WhatsApp ao convidado quando ele confirma ou recusa presença.
                    </p>
                  </div>
                  <Toggle enabled={inv.notifyGuestOnRsvp !== false} onToggle={v => updateInv({ notifyGuestOnRsvp: v })} />
                </div>
                {inv.notifyGuestOnRsvp !== false && <RsvpCardPicker inv={inv} updateInv={updateInv} />}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid hsl(var(--border))" }}>
                  <div style={{ paddingRight: "1rem" }}>
                    <label className="label" style={{ marginBottom: "0.2rem" }}>Lembrete automático de confirmação</label>
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                      Envia por WhatsApp o modelo de Lembrete (aba Mensagens) 3 dias antes do prazo, aos convidados que ainda não confirmaram.
                    </p>
                  </div>
                  <Toggle enabled={inv.rsvpReminderEnabled === true} onToggle={v => updateInv({ rsvpReminderEnabled: v })} />
                </div>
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
    </div>
  );
}
