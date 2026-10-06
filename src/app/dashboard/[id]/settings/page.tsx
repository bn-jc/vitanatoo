"use client";
import React from "react";
import Link from "next/link";
import { Settings, MapPin } from "lucide-react";
import { useSettingsContext } from "./SettingsContext";
import NameOrderPicker from "@/components/dashboard/settings/NameOrderPicker";
import { SHARE_TITLE_MAX_LENGTH, inviteTitle } from "@/lib/couple-names";

export default function SettingsGeralPage() {
  const {
    inv,
    updateInv,
    brideNameError,
    groomNameError,
  } = useSettingsContext();

  if (!inv) return null;

  return (
            <div style={{ display: "grid", gap: "2rem" }}>
      {/* 1. Informações Básicas */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Settings size={18} className="grad" /> O essencial
        </h3>
        <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Nome do convite (só para si)</label>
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
            <label className="label" htmlFor="share-title">Título quando partilham o link</label>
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

          <p className="settings-hint" style={{ gridColumn: "1 / -1", margin: 0 }}>
            A capa, as cores e a música estão em <Link href={`/dashboard/${inv.id}/settings/media`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Capa & Aspeto</Link>; cada parte do convite (história, programa, presentes, confirmação…) em <Link href={`/dashboard/${inv.id}/settings/sections`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Secções</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
