"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Settings, MapPin } from "lucide-react";
import { useSettingsContext } from "./SettingsContext";
import { useInstance } from "@/lib/InstanceContext";
import { DATE_LOCKED, NAMES_LOCKED, dateLocked, namesLocked } from "@/lib/event-locks";
import AddDayCard from "@/components/dashboard/settings/AddDayCard";
import { getCurrentUser } from "@/lib/users";
import NameOrderPicker from "@/components/dashboard/settings/NameOrderPicker";
import RelationPicker from "@/components/dashboard/settings/RelationPicker";
import { SHARE_TITLE_MAX_LENGTH, inviteTitle } from "@/lib/couple-names";
import { validateName } from "@/lib/validation";
import {
  HONOREE_AGE_MAX, HONOREE_NAME_MAX_LENGTH, HOSTS_LINE_MAX_LENGTH, isBirthday, isHonoreeAge, ofHonoree,
} from "@/lib/invitation-types";
import { changeAnniversaryYears, isAnniversary, isWedding } from "@/lib/invitation-types";

const fieldError: React.CSSProperties = { color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 };

export default function SettingsGeralPage() {
  const {
    inv,
    updateInv,
    brideNameError,
    groomNameError,
  } = useSettingsContext();
  const { mode } = useInstance();
  const [savedDate] = useState(inv?.eventDate);
  // One of us helping, inside the customer's account, can correct what's fixed.
  const [helping, setHelping] = useState(false);
  useEffect(() => { void getCurrentUser().then((user) => setHelping(!!user?.actingAdmin)); }, []);

  if (!inv) return null;
  const birthday = isBirthday(inv);
  const anniversary = isAnniversary(inv);
  const party = !isWedding(inv);
  // The lock follows what was saved, not the date being typed.
  const fixedNames = !helping && namesLocked(mode, inv);
  const fixedDate = !helping && dateLocked(mode, { ...inv, eventDate: savedDate });
  const honoreeNameError = birthday ? validateName(inv.honoreeName || "", true) : null;
  const ageError = party && inv.honoreeAge != null && !isHonoreeAge(inv.honoreeAge)
    ? `${anniversary ? "Os anos de casados devem ser" : "A idade deve ser"} um número de 1 a ${HONOREE_AGE_MAX}.` : null;
  const firstName = (inv.honoreeName || "").trim().split(/\s+/)[0];

  return (
            <div style={{ display: "grid", gap: "2rem" }}>
      {/* 1. Informações Básicas */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Settings size={18} className="grad" /> O essencial
        </h3>
        <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label htmlFor="settings-nome-do-convite-so" className="label">Nome do convite (só para si)</label>
            <input id="settings-nome-do-convite-so" type="text" className="input" value={inv.title || ""} onChange={e => updateInv({ title: e.target.value })} />
          </div>
          {fixedNames && (
            <p id="settings-names-fixed" className="settings-hint" style={{ gridColumn: "1/-1", margin: 0 }}>
              {inv.publishedAt ? NAMES_LOCKED : "É outro dia do mesmo evento, por isso os nomes são os mesmos. Se houver um erro, fale connosco e corrigimos."}
            </p>
          )}
          {birthday ? <>
          <div className="field">
            <label htmlFor="settings-honoree-name" className="label">Nome do aniversariante</label>
            <input id="settings-honoree-name" type="text" disabled={fixedNames} aria-describedby={fixedNames ? "settings-names-fixed" : undefined} className="input" placeholder="Ex: Ayla" maxLength={HONOREE_NAME_MAX_LENGTH} value={inv.honoreeName || ""} onChange={e => updateInv({ honoreeName: e.target.value })} />
            {honoreeNameError && <div style={fieldError}>⚠️ {honoreeNameError}</div>}
          </div>
          <div className="field">
            <label htmlFor="settings-honoree-age" className="label">Quantos anos faz</label>
            <input id="settings-honoree-age" type="number" inputMode="numeric" min={1} max={HONOREE_AGE_MAX} className="input" placeholder="Ex: 1"
              value={inv.honoreeAge ?? ""}
              onChange={e => updateInv({ honoreeAge: e.target.value === "" ? null : Number(e.target.value) })} />
            {ageError && <div style={fieldError}>⚠️ {ageError}</div>}
          </div>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <span id="settings-honoree-pronoun" className="label">Como nos referimos a quem faz anos</span>
            <div role="radiogroup" aria-labelledby="settings-honoree-pronoun" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {(["ela", "ele"] as const).map(p => {
                const on = (inv.honoreePronoun || "ela") === p;
                return (
                  <button key={p} type="button" role="radio" aria-checked={on}
                    className={`btn ${on ? "btn-primary" : "btn-ghost"}`}
                    style={{ padding: "0.55rem 1.1rem", color: on ? "white" : undefined }}
                    onClick={() => updateInv({ honoreePronoun: p })}>
                    {p === "ela" ? "Ela" : "Ele"}{firstName ? ` (${p === "ela" ? "da" : "do"} ${firstName})` : ""}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label htmlFor="settings-hosts-line" className="label">Quem convida (opcional)</label>
            <textarea id="settings-hosts-line" className="input" rows={2} style={{ borderRadius: "1rem", resize: "vertical" }} maxLength={HOSTS_LINE_MAX_LENGTH}
              placeholder={firstName ? `Ex: Os pais ${ofHonoree(inv)}` : "Ex: Os pais da Ayla"}
              value={inv.hostsLine || ""} onChange={e => updateInv({ hostsLine: e.target.value })} />
            <p style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.35rem" }}>
              Aparece no convite como «Com carinho, …» e nas mensagens aos convidados («Luísa e Benjamim têm o prazer de o(a) convidar…»). Pode mudar de linha: os nomes ficam então por baixo de «Com carinho,». A fotografia de quem faz anos é a da capa, em Capa &amp; Aspeto.
            </p>
          </div>
          <div style={{ gridColumn: "1/-1" }}>
            <RelationPicker idPrefix="settings" value={inv.honoreeRelation ?? null} pronoun={inv.honoreePronoun} onChange={(r) => updateInv({ honoreeRelation: r })} />
          </div>
          </> : <>
          <div className="field">
            <label htmlFor="settings-nome-da-noiva" className="label">{anniversary ? "Nome dela" : "Nome da Noiva"}</label>
            <input id="settings-nome-da-noiva" type="text" disabled={fixedNames} aria-describedby={fixedNames ? "settings-names-fixed" : undefined} className="input" placeholder="Ex: Maria" value={inv.brideName || ""} onChange={e => updateInv({ brideName: e.target.value })} />
            {brideNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideNameError}</div>}
          </div>
          <div className="field">
            <label htmlFor="settings-nome-do-noivo" className="label">{anniversary ? "Nome dele" : "Nome do Noivo"}</label>
            <input id="settings-nome-do-noivo" type="text" disabled={fixedNames} aria-describedby={fixedNames ? "settings-names-fixed" : undefined} className="input" placeholder="Ex: João" value={inv.groomName || ""} onChange={e => updateInv({ groomName: e.target.value })} />
            {groomNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomNameError}</div>}
          </div>
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <NameOrderPicker inv={inv} updateInv={updateInv} />
          </div>
          {anniversary && (
            <div className="field" style={{ gridColumn: "1/-1" }}>
              <label htmlFor="settings-years-married" className="label">Quantos anos de casados</label>
              <input id="settings-years-married" type="number" inputMode="numeric" min={1} max={HONOREE_AGE_MAX} className="input" placeholder="Ex: 1"
                value={inv.honoreeAge ?? ""}
                onChange={e => updateInv(changeAnniversaryYears(inv, e.target.value === "" ? null : Number(e.target.value)))} />
              {ageError && <div style={fieldError}>⚠️ {ageError}</div>}
            </div>
          )}
          </>}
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
              O título que aparece no separador do navegador e na pré-visualização do link no WhatsApp (ex: &quot;{birthday ? "Aniversário da Ayla" : anniversary ? "1.º aniversário de casamento de Luy & Ben" : "Casamento de Luy & Ben"}&quot;). Deixem vazio para usar o título acima, em cinzento.
            </p>
          </div>
          <div className="field">
            <label htmlFor="settings-data-do-casamento" className="label">{party ? "Data da festa" : "Data do Casamento"}</label>
            <input id="settings-data-do-casamento"
              type="date"
              className="input"
              disabled={fixedDate}
              aria-describedby={fixedDate ? "settings-date-fixed" : undefined}
              value={inv.eventDate?.split('T')[0] || ""}
              onChange={e => updateInv({ eventDate: e.target.value })}
            />
            {fixedDate && <p id="settings-date-fixed" className="settings-hint" style={{ margin: "0.35rem 0 0" }}>{DATE_LOCKED}</p>}
          </div>
          <div className="field">
            <label htmlFor="settings-local-do-casamento" className="label">{party ? "Local da festa" : "Local do Casamento"}</label>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", position: "relative" }}>
              <MapPin size={16} style={{ position: "absolute", left: "0.85rem", color: "hsl(var(--fg2))" }} />
              <input id="settings-local-do-casamento" type="text" className="input" style={{ paddingLeft: "2.25rem" }} placeholder="Ex: Salão Nobre, Maputo" value={inv.location || ""} onChange={e => updateInv({ location: e.target.value })} />
            </div>
          </div>

          <p className="settings-hint" style={{ gridColumn: "1 / -1", margin: 0 }}>
            A capa, as cores e a música estão em <Link href={`/dashboard/${inv.id}/settings/media`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Capa & Aspeto</Link>; cada parte do convite (história, programa, presentes, confirmação…) em <Link href={`/dashboard/${inv.id}/settings/sections`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Secções</Link>.
          </p>
        </div>
      </div>
      {mode === "platform" && <AddDayCard inv={inv} />}
    </div>
  );
}
