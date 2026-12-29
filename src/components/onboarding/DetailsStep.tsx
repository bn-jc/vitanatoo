"use client";
import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { HONOREE_AGE_MAX, HONOREE_NAME_MAX_LENGTH } from "@/lib/invitation-types";
import { parsedAge, type InvitationDetails } from "@/lib/new-invitation";
import { validateName } from "@/lib/validation";
import ChoicePair from "./ChoicePair";

type Field = "brideName" | "groomName" | "honoreeName" | "honoreePronoun" | "honoreeAge" | "eventDate";

/** What's missing or wrong, in the order the fields are asked. */
export function detailProblems(d: InvitationDetails): [Field, string][] {
  const name = (value: string, missing: string) => (value.trim() ? validateName(value) : missing);
  const anniversary = d.type === "anniversary";
  const date = d.eventDate ? null : d.type === "wedding" ? "Escolha a data do casamento." : "Escolha a data da festa.";
  const problems: [Field, string | null][] = d.type === "birthday"
    ? [
        ["honoreeName", name(d.honoreeName, "Escreva o nome de quem faz anos.")],
        ["honoreePronoun", d.honoreePronoun ? null : "Escolha uma das duas."],
        ["honoreeAge", d.honoreeAge.trim() && parsedAge(d.honoreeAge) === null ? `Escreva um número de 1 a ${HONOREE_AGE_MAX}.` : null],
        ["eventDate", date],
      ]
    : [
        ["brideName", name(d.brideName, anniversary ? "Escreva o nome dela." : "Escreva o nome da noiva.")],
        ["groomName", name(d.groomName, anniversary ? "Escreva o nome dele." : "Escreva o nome do noivo.")],
        ["honoreeAge", anniversary && parsedAge(d.honoreeAge) === null ? `Escreva um número de 1 a ${HONOREE_AGE_MAX}.` : null],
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

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="onb-form">
      <h1 className="onb-title">O que vai celebrar?</h1>
      <ChoicePair label="O que vai celebrar?" value={d.type} options={[["wedding", "Casamento"], ["birthday", "Aniversário"], ["anniversary", "Aniversário de casamento"]]} onChange={(type) => { setTried(false); onChange({ type }); }} />

      {d.type === "birthday" ? (
        <>
          {input("honoreeName", "Quem faz anos?", { placeholder: "Ex: Ayla", maxLength: HONOREE_NAME_MAX_LENGTH })}
          <div className="field">
            <span id="onb-pronoun" className="onb-label">Ela ou ele?</span>
            <ChoicePair labelledBy="onb-pronoun" value={d.honoreePronoun} firstRef={pronounRef}
              options={[["ela", "Ela"], ["ele", "Ele"]]}
              onChange={(honoreePronoun) => onChange({ honoreePronoun })} />
            {problem("honoreePronoun")}
          </div>
          <div className="onb-age-date">
            {input("honoreeAge", "Idade que faz", { type: "number", inputMode: "numeric", min: 1, max: HONOREE_AGE_MAX, placeholder: "Ex: 1" })}
            {input("eventDate", "Data da festa", { type: "date" })}
          </div>
        </>
      ) : d.type === "anniversary" ? (
        <>
          {input("brideName", "Nome dela", { placeholder: "Ex: Maria" })}
          {input("groomName", "Nome dele", { placeholder: "Ex: João" })}
          <div className="onb-age-date">
            {input("honoreeAge", "Anos de casados", { type: "number", inputMode: "numeric", min: 1, max: HONOREE_AGE_MAX, placeholder: "Ex: 1" })}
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
