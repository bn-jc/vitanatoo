"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { getTemplate, type Template } from "@/lib/templates";
import { templateScreens } from "@/lib/onboarding-templates";

/** Step 2: the look, shown as real screens of real invitations, with one already chosen. */
export default function LookStep({ first, rest, chosen, creating, onChoose, onShowAll, onBack, onCreate }: {
  first: Template[];
  rest: Template[];
  chosen: string;
  creating: boolean;
  onChoose: (id: string) => void;
  onShowAll: () => void;
  onBack: () => void;
  onCreate: () => void;
}) {
  const [all, setAll] = useState(() => rest.some((t) => t.id === chosen));
  const titleRef = useRef<HTMLHeadingElement>(null);
  // A new step starts at its top, and a screen reader hears where it is.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const template = getTemplate(chosen);

  return (
    <div className="onb-form">
      <div>
        <h1 ref={titleRef} tabIndex={-1} className="onb-title">Escolha o modelo</h1>
        <p className="onb-sub">Pode mudá-lo quando quiser.</p>
      </div>

      <div className="onb-look">
        <div className="onb-look-shown" style={{ background: template.category === "Dark" ? template.colors.card : template.colors.accent ?? template.colors.bg }}>
          {templateScreens(chosen).map((src) => <img key={src} src={src} alt="" width={375} height={700} decoding="async" />)}
        </div>
        <p className="onb-look-about" aria-live="polite"><strong>{template.name}.</strong> {template.about}</p>

        <div role="radiogroup" aria-label="Modelo" className="onb-looks">
          {(all ? [...first, ...rest] : first).map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === chosen} disabled={creating} className="onb-look-option" onClick={() => onChoose(t.id)}>
              <span className="onb-look-thumb">
                <img src={templateScreens(t.id)[0]} alt="" width={375} height={700} decoding="async" />
                {t.id === chosen && <span className="onb-look-check"><Check size={14} strokeWidth={3} /></span>}
              </span>
              {t.name}
            </button>
          ))}
        </div>
        {!all && rest.length > 0 && (
          <button type="button" className="onb-more" onClick={() => { setAll(true); onShowAll(); }}>Ver todos os modelos ({first.length + rest.length})</button>
        )}
      </div>

      <div className="onb-actions">
        <button type="button" className="btn btn-ghost onb-back" aria-label="Voltar" disabled={creating} onClick={onBack}><ArrowLeft size={18} /></button>
        <button type="button" className="btn btn-primary" disabled={creating} onClick={onCreate}>
          {creating ? <><Loader2 className="spin" size={18} /> A criar o convite…</> : "Criar convite"}
        </button>
      </div>
    </div>
  );
}
