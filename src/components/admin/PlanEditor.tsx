"use client";
import { useState } from "react";
import { Tag } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { planChanges, type PlanDraft } from "@/hooks/admin/useAdminPlans";
import { primaryButton } from "./admin-styles";

const hintStyle = { color: "hsl(var(--fg2))", fontSize: "0.8rem", marginTop: "0.35rem" } as const;
const checkStyle = { display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem", cursor: "pointer" } as const;

/** /admin's form for one plan, new or existing. It confirms what will change before saving; the server checks it all again. */
export default function PlanEditor({ idPrefix, initial, onSave, onCancel, isNew = false, usedBy = 0 }: {
  idPrefix: string;
  initial: PlanDraft;
  onSave: (draft: PlanDraft) => Promise<string | null>;
  onCancel: () => void;
  isNew?: boolean;
  /** How many invitations and accounts have it: its new limits reach them at once. */
  usedBy?: number;
}) {
  const [draft, setDraft] = useState<PlanDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof PlanDraft>(key: K, value: PlanDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const id = (name: string) => `${idPrefix}-${name}`;

  const [asking, setAsking] = useState(false);
  const changes = planChanges(initial, draft);

  const save = async () => {
    setSaving(true);
    setError(await onSave(draft));
    setSaving(false);
  };

  const number = (key: "price" | "priceMax" | "guestLimit" | "invitationLimit", label: string, hint?: string, placeholder?: string) => (
    <div className="field">
      <label className="label" htmlFor={id(key)}>{label}</label>
      <input id={id(key)} className="input" inputMode="numeric" placeholder={placeholder} value={draft[key]}
        onChange={(e) => set(key, e.target.value.replace(/[^\d]/g, ""))} />
      {hint && <div style={hintStyle}>{hint}</div>}
    </div>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); setAsking(true); }} noValidate style={{ display: "grid", gap: "1rem" }}>
      {error && <AuthAlert message={error} />}
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))" }}>
        <div className="field">
          <label className="label" htmlFor={id("name")}>Nome</label>
          <input id={id("name")} className="input" placeholder="Casamento Essencial" value={draft.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div className="field">
          <label className="label" htmlFor={id("audience")}>Para quem</label>
          <input id={id("audience")} className="input" placeholder="Até 120 convidados" value={draft.audience} onChange={(e) => set("audience", e.target.value)} />
        </div>
        <div className="field">
          <label className="label" htmlFor={id("eventType")}>Tipo de evento</label>
          <select id={id("eventType")} className="input" value={draft.eventType} onChange={(e) => set("eventType", e.target.value as PlanDraft["eventType"])}>
            <option value="wedding">Só casamentos</option>
            <option value="birthday">Só aniversários</option>
            <option value="">Qualquer evento</option>
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))" }}>
        {number("price", "Preço (MZN)", draft.priceFrom ? "Vazio: “Sob orçamento”, sem preço à vista." : undefined, draft.priceFrom ? undefined : "4000")}
        {number("priceMax", "Até (MZN, opcional)", "Para um intervalo, ex.: 1 500 – 2 500.")}
        {number("guestLimit", "Pessoas por convite", "Vazio: sem limite. Cada convidado conta pelas pessoas do convite.")}
        {number("invitationLimit", "Convites por conta", "Só conta nos planos antigos, dados à conta.")}
      </div>

      <div className="field">
        <label className="label" htmlFor={id("features")}>O que inclui (um por linha)</label>
        <textarea id={id("features")} className="input" rows={4} style={{ resize: "vertical", minHeight: "6rem" }}
          placeholder={"Convite personalizado por convidado\nConfirmações e lembretes automáticos"}
          value={draft.features} onChange={(e) => set("features", e.target.value)} />
      </div>

      <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
        <label style={checkStyle}><input type="checkbox" checked={draft.priceFrom} disabled={!!draft.priceMax} onChange={(e) => set("priceFrom", e.target.checked)} /> &ldquo;A partir de&rdquo; (12 000+), ou sob orçamento</label>
        <label style={checkStyle}><input type="checkbox" checked={draft.highlighted} onChange={(e) => set("highlighted", e.target.checked)} /> Em destaque (&ldquo;Recomendado&rdquo;)</label>
        <label style={checkStyle}><input type="checkbox" checked={draft.isPublic} onChange={(e) => set("isPublic", e.target.checked)} /> Mostrar na página inicial</label>
      </div>

      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button type="submit" className="btn btn-primary" style={primaryButton} disabled={saving || !draft.name.trim() || (!draft.price && !draft.priceFrom) || changes.length === 0}>
          {saving ? "A guardar…" : isNew ? "Criar plano" : "Guardar"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancelar</button>
      </div>
      <Portal>
        <ConfirmModal onCancel={() => setAsking(false)} confirmModal={{
          show: asking,
          tone: "primary",
          careful: true,
          icon: Tag,
          title: isNew ? "Criar este plano?" : `Mudar o plano "${initial.name}"?`,
          description: draft.isPublic ? "Fica logo à vista de todos na página inicial." : "Fica escondido da página inicial.",
          changes: isNew ? undefined : changes,
          note: !isNew && usedBy > 0 ? `${usedBy === 1 ? "Já há quem tenha este plano" : `${usedBy} convites ou contas já têm este plano`}: o que mudar vale logo para eles.` : undefined,
          confirmText: isNew ? "Criar plano" : "Mudar plano",
          onConfirm: () => void save(),
        }} />
      </Portal>
    </form>
  );
}
