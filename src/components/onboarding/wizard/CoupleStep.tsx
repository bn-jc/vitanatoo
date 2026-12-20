"use client";
import React from "react";
import { Calendar, User } from "lucide-react";
import { validateName } from "@/lib/validation";

export interface WeddingWizardForm {
  brideName: string;
  groomName: string;
  brideFather: string;
  brideMother: string;
  groomFather: string;
  groomMother: string;
  eventDate: string;
  musicUrl: string;
}

type NameKey = "brideName" | "groomName" | "brideFather" | "brideMother" | "groomFather" | "groomMother";

/** Each name's error, if it's filled in and not a valid name (the couple's must be full words). */
function nameErrors(form: WeddingWizardForm): Record<NameKey, string | null> {
  const check = (value: string, strict = false) => (value ? validateName(value, strict) : null);
  return {
    brideName: check(form.brideName, true),
    groomName: check(form.groomName, true),
    brideMother: check(form.brideMother),
    brideFather: check(form.brideFather),
    groomMother: check(form.groomMother),
    groomFather: check(form.groomFather),
  };
}

/** Whether the couple step can move on: both names and the date, and no name errors. */
export function coupleStepComplete(form: WeddingWizardForm): boolean {
  return !!(form.brideName && form.groomName && form.eventDate) && Object.values(nameErrors(form)).every((e) => !e);
}

interface NameFieldProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}

function NameField({ id, label, placeholder, value, error, onChange }: NameFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id} className="label">{label}</label>
      <div className="input-wrap"><User className="input-icon" size={17} /><input id={id} type="text" placeholder={placeholder} className="input" value={value} onChange={e => onChange(e.target.value)} /></div>
      {error && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {error}</div>}
    </div>
  );
}

const FIELDS: Record<NameKey, { id: string; label: string; placeholder: string }> = {
  brideName: { id: "invitation-wizard-nome-da-noiva", label: "Nome da Noiva", placeholder: "Ex: Maria" },
  groomName: { id: "invitation-wizard-nome-do-noivo", label: "Nome do Noivo", placeholder: "Ex: João" },
  brideMother: { id: "invitation-wizard-mae-da-noiva", label: "Mãe da Noiva", placeholder: "Ex: Maria Silva" },
  brideFather: { id: "invitation-wizard-pai-da-noiva", label: "Pai da Noiva", placeholder: "Ex: José Silva" },
  groomMother: { id: "invitation-wizard-mae-do-noivo", label: "Mãe do Noivo", placeholder: "Ex: Ana Santos" },
  groomFather: { id: "invitation-wizard-pai-do-noivo", label: "Pai do Noivo", placeholder: "Ex: António Santos" },
};

/** The wedding wizard's first step: the couple's names, optionally their parents', and the date. */
interface CoupleStepProps {
  form: WeddingWizardForm;
  setForm: React.Dispatch<React.SetStateAction<WeddingWizardForm>>;
  /** Whether the parents' names are open; kept by the wizard, so it survives going back from the next step. */
  showParents: boolean;
  setShowParents: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function CoupleStep({ form, setForm, showParents, setShowParents }: CoupleStepProps) {
  const errors = nameErrors(form);
  const field = (key: NameKey) => (
    <NameField {...FIELDS[key]} value={form[key]} error={errors[key]} onChange={(value) => setForm(p => ({ ...p, [key]: value }))} />
  );

  return (
    <>
      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Quem vai casar? 💍</h2>
        <p style={{ color: "hsl(var(--fg2))" }}>Os nomes e a data do vosso grande dia. O local de cada evento pode ser definido depois, no Programa.</p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div className="responsive-two-col">
          {field("brideName")}
          {field("groomName")}
        </div>

        {/* Collapsible parent names */}
        <button
          type="button"
          onClick={() => setShowParents(p => !p)}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "none", border: "none", color: "hsl(var(--p))", fontWeight: 700, fontSize: "0.85rem", cursor: "pointer", padding: "0.25rem 0", width: "fit-content" }}
        >
          <span style={{ fontSize: "1.1rem", transition: "transform 0.2s", display: "inline-block", transform: showParents ? "rotate(90deg)" : "none" }}>›</span>
          {showParents ? "Ocultar nomes da família" : "Adicionar família (opcional)"}
        </button>

        {showParents && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid hsl(var(--p)/0.2)" }}>
            <div className="responsive-two-col">
              {field("brideMother")}
              {field("brideFather")}
            </div>
            <div className="responsive-two-col">
              {field("groomMother")}
              {field("groomFather")}
            </div>
          </div>
        )}

        <div style={{ height: 1, background: "hsl(var(--border))", margin: "0.25rem 0" }} />

        <div className="field">
          <label htmlFor="invitation-wizard-data-do-casamento" className="label">Data do Casamento</label>
          <div className="input-wrap"><Calendar className="input-icon" size={17} /><input id="invitation-wizard-data-do-casamento" type="date" className="input" value={form.eventDate} onChange={e => setForm(p => ({ ...p, eventDate: e.target.value }))} /></div>
        </div>
      </div>
    </>
  );
}
