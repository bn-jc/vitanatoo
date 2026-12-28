"use client";
import { HONOREE_RELATIONS, relationLabel, type HonoreeRelation } from "@/lib/invitation-types";

/**
 * Who the honoree is to the hosts (optional), for the WhatsApp invitation's
 * "o aniversário do seu filho Elon".
 */
export default function RelationPicker({ value, pronoun, onChange, idPrefix = "settings" }: {
  value: HonoreeRelation | null;
  pronoun: string | null | undefined;
  onChange: (relation: HonoreeRelation | null) => void;
  idPrefix?: string;
}) {
  const options: [HonoreeRelation | null, string][] = [[null, "Não dizer"], ...HONOREE_RELATIONS.map((r) => [r, relationLabel(r, pronoun)] as [HonoreeRelation, string])];
  return (
    <div className="field">
      <span id={`${idPrefix}-relation-label`} className="label">Parentesco com quem convida (opcional)</span>
      <div role="radiogroup" aria-labelledby={`${idPrefix}-relation-label`} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {options.map(([r, label]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={value === r}
            className={`btn ${value === r ? "btn-primary" : "btn-ghost"}`}
            style={{ padding: "0.5rem 1rem", color: value === r ? "white" : undefined }}
            onClick={() => onChange(r)}
          >
            {label}
          </button>
        ))}
      </div>
      <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginTop: "0.3rem" }}>Nas mensagens: «…para o aniversário do seu filho Elon», ou «…para o seu aniversário» com «O próprio».</div>
    </div>
  );
}
