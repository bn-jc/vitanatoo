"use client";
import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { HONOREE_AGE_MAX, HONOREE_NAME_MAX_LENGTH, type HonoreePronoun, type InvitationType } from "@/lib/invitation-types";
import { validateName } from "@/lib/validation";
import ChoicePair from "./ChoicePair";

export interface InvitationDetails {
  type: InvitationType;
  brideName: string;
  groomName: string;
  honoreeName: string;
  honoreePronoun: HonoreePronoun | null;
  /** As typed; blank is allowed. */
  honoreeAge: string;
  eventDate: string;
}

type Field = "brideName" | "groomName" | "honoreeName" | "honoreePronoun" | "honoreeAge" | "eventDate";

/** The age as a number, or null when it's blank or not one. */
export function parsedAge(age: string): number | null {
  const n = Number(age);
  return age.trim() && Number.isInteger(n) && n >= 1 && n <= HONOREE_AGE_MAX ? n : null;
}

/** What's missing or wrong, in the order the fields are asked. */
export function detailProblems(d: InvitationDetails): [Field, string][] {
  const name = (value: string, missing: string) => (value.trim() ? validateName(value) : missing);
  const date = d.eventDate ? null : d.type === "birthday" ? "Escolha a data da festa." : "Escolham a data do casamento.";
  const problems: [Field, string | null][] = d.type === "birthday"
    ? [
        ["honoreeName", name(d.honoreeName, "Escreva o nome de quem faz anos.")],
        ["honoreePronoun", d.honoreePronoun ? null : "Escolha uma das duas."],
        ["honoreeAge", d.honoreeAge.trim() && parsedAge(d.honoreeAge) === null ? `Escreva um número de 1 a ${HONOREE_AGE_MAX}.` : null],
        ["eventDate", date],
      ]
    : [
        ["brideName", name(d.brideName, "Escrevam o nome da noiva.")],
        ["groomName", name(d.groomName, "Escrevam o nome do noivo.")],
        ["eventDate", date],
      ];
  return problems.filter((p): p is [Field, string] => !!p[1]);
}

/** Step 1: what's celebrated, whose it is and when. Everything else has a good default or waits for Settings. */
export default function DetailsStep({ details: d, onChange, onNext }: {
  details: InvitationDetails;
  onChange: (change: Partial<InvitationDetails>) => void;
  onNext: () => void;
}) {
  // Problems show once they try to go on, not while they're still typing.
  const [tried, setTried] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const pronounRef = useRef<HTMLButtonElement>(null);
  const problems = Object.fromEntries(tried ? detailProblems(d) : []) as Partial<Record<Field, string>>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const [first] = detailProblems(d);
    if (!first) return onNext();
    setTried(true);
    if (first[0] === "honoreePronoun") pronounRef.current?.focus();
    else formRef.current?.querySelector<HTMLInputElement>(`#onb-${first[0]}`)?.focus();
  };

  const problem = (field: Field) => problems[field] && <p id={`onb-${field}-problem`} className="onb-problem">{problems[field]}</p>;
  const input = (field: Exclude<Field, "honoreePronoun">, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field">
      <label htmlFor={`onb-${field}`} className="onb-label">{label}</label>
      <input id={`onb-${field}`} type="text" autoComplete="off" className="input onb-input" value={d[field]} aria-invalid={!!problems[field]} aria-describedby={problems[field] ? `onb-${field}-problem` : undefined}
        onChange={(e) => onChange({ [field]: e.target.value })} {...props} />
      {problem(field)}
    </div>
  );
  const firstName = d.honoreeName.trim().split(/\s+/)[0];

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="onb-form">
      <h1 className="onb-title">O que vão celebrar?</h1>
      <ChoicePair label="O que vão celebrar?" value={d.type} options={[["wedding", "Casamento"], ["birthday", "Aniversário"]]} onChange={(type) => { setTried(false); onChange({ type }); }} />

      {d.type === "birthday" ? (
        <>
          {input("honoreeName", "Quem faz anos?", { placeholder: "Ex: Ayla", maxLength: HONOREE_NAME_MAX_LENGTH })}
          <div className="field">
            <span id="onb-pronoun" className="onb-label">Ela ou ele?</span>
            <ChoicePair labelledBy="onb-pronoun" value={d.honoreePronoun} firstRef={pronounRef}
              options={[["ela", firstName ? `Ela, a ${firstName}` : "Ela"], ["ele", firstName ? `Ele, o ${firstName}` : "Ele"]]}
              onChange={(honoreePronoun) => onChange({ honoreePronoun })} />
            {problem("honoreePronoun")}
          </div>
          <div className="onb-age-date">
            {input("honoreeAge", "Idade que faz", { type: "number", inputMode: "numeric", min: 1, max: HONOREE_AGE_MAX, placeholder: "Ex: 1" })}
            {input("eventDate", "Data da festa", { type: "date" })}
          </div>
        </>
      ) : (
        <>
          {input("brideName", "Nome da noiva", { placeholder: "Ex: Maria" })}
          {input("groomName", "Nome do noivo", { placeholder: "Ex: João" })}
          {input("eventDate", "Data do casamento", { type: "date" })}
        </>
      )}

      <div className="onb-actions">
        <button type="submit" className="btn btn-primary">Escolher o modelo <ArrowRight size={18} /></button>
      </div>
    </form>
  );
}
