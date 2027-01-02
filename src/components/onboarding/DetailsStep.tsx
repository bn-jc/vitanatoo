"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { HONOREE_AGE_MAX, HONOREE_NAME_MAX_LENGTH } from "@/lib/invitation-types";
import { parsedAge, type InvitationDetails } from "@/lib/new-invitation";
import { isPastDay } from "@/lib/rsvp-deadline";
import { FREE_GUEST_LIMIT } from "@/lib/plans";
import { validateName } from "@/lib/validation";
import ChoicePair from "./ChoicePair";

type Field = "brideName" | "groomName" | "honoreeName" | "honoreePronoun" | "honoreeAge" | "eventDate";

/** What's missing or wrong, in the order the fields are asked. */
export function detailProblems(d: InvitationDetails): [Field, string][] {
  const name = (value: string, missing: string) => (value.trim() ? validateName(value) : missing);
  const date = d.eventDate ? (isPastDay(d.eventDate) ? "Esta data já passou. Confirme o ano." : null) : d.type === "birthday" ? "Escolha a data da festa." : "Escolha a data do casamento.";
  const problems: [Field, string | null][] = d.type === "birthday"
    ? [
        ["honoreeName", name(d.honoreeName, "Escreva o nome de quem faz anos.")],
        ["honoreePronoun", d.honoreePronoun ? null : "Escolha uma das duas."],
        ["honoreeAge", d.honoreeAge.trim() && parsedAge(d.honoreeAge) === null ? `Escreva um número de 1 a ${HONOREE_AGE_MAX}.` : null],
        ["eventDate", date],
      ]
    : [
        ["brideName", name(d.brideName, "Escreva o nome da noiva.")],
        ["groomName", name(d.groomName, "Escreva o nome do noivo.")],
        ["eventDate", date],
      ];
  return problems.filter((p): p is [Field, string] => !!p[1]);
}

/** Step 1: what's celebrated, whose it is and when. Everything else has a good default or waits for Settings. */
export default function DetailsStep({ details: d, returned, visitor = false, onChange, onNext }: {
  details: InvitationDetails;
  /** Back from step 2: a screen reader hears where it is again. */
  returned: boolean;
  /** Before having an account (/criar-convite): what the ad said, that it costs nothing and the account comes last. */
  visitor?: boolean;
  onChange: (change: Partial<InvitationDetails>) => void;
  onNext: () => void;
}) {
  // Problems show once they try to go on, not while they're still typing.
  const [tried, setTried] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const pronounRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!returned) return;
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [returned]);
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
      <h1 ref={titleRef} tabIndex={-1} className="onb-title">O que vai celebrar?</h1>
      <ChoicePair label="O que vai celebrar?" value={d.type} options={[["wedding", "Casamento"], ["birthday", "Aniversário"]]} onChange={(type) => { setTried(false); onChange({ type }); }} />

      {d.type === "birthday" ? (
        <>
          {input("honoreeName", "Quem faz anos?", { placeholder: "Ex: Ayla", maxLength: HONOREE_NAME_MAX_LENGTH })}
          <div className="field">
            <span id="onb-pronoun" className="onb-label">Ela ou ele?</span>
            <ChoicePair labelledBy="onb-pronoun" value={d.honoreePronoun} firstRef={pronounRef} problemId={problems.honoreePronoun && "onb-honoreePronoun-problem"}
              options={[["ela", "Ela"], ["ele", "Ele"]]}
              onChange={(honoreePronoun) => onChange({ honoreePronoun })} />
            {problem("honoreePronoun")}
          </div>
          <div className="onb-age-date">
            {input("honoreeAge", "Idade que faz", { type: "number", inputMode: "numeric", min: 1, max: HONOREE_AGE_MAX, placeholder: "Opcional" })}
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
        {visitor && <p className="onb-last" style={{ textWrap: "balance" }}>Grátis até {FREE_GUEST_LIMIT} pessoas. A conta só no fim.</p>}
        <button type="submit" className="btn btn-primary">Escolher o modelo <ArrowRight size={18} /></button>
      </div>
    </form>
  );
}
