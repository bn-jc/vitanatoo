"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { getTemplate, type Template } from "@/lib/templates";
import { showInPreview, type InvitationDetails } from "@/lib/new-invitation";
import { radioKeys, radioTabIndex } from "@/lib/radio-keys";
import { templateThumb } from "@/lib/onboarding-templates";
import FullPreview from "./FullPreview";

/** Step 2: the look. The chosen template is the real invitation, with their own names; the others are pictures to choose from. */
export default function LookStep({ details, first, rest, chosen, creating, visitor, onChoose, onShowAll, onBack, onCreate }: {
  details: InvitationDetails;
  first: Template[];
  rest: Template[];
  chosen: string;
  creating: boolean;
  /** Without an account yet: the next step is creating it, to save the invitation. */
  visitor: boolean;
  onChoose: (id: string) => void;
  onShowAll: () => void;
  onBack: () => void;
  onCreate: () => void;
}) {
  const [all, setAll] = useState(() => rest.some((t) => t.id === chosen));
  // The iframe reads what's stored, so it only opens once there's something.
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const restRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // A new step starts at its top, and a screen reader hears where it is.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  useEffect(() => {
    showInPreview(details, chosen);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
  }, [details, chosen]);
  const template = getTemplate(chosen);
  const save = visitor ? "Guardar o convite" : "Criar convite";
  // The others appear under the first three, often below the screen: go to them.
  const showAll = () => {
    flushSync(() => setAll(true));
    onShowAll();
    restRef.current?.focus({ preventScroll: true });
    restRef.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <div className="onb-form">
      <div>
        <h1 ref={titleRef} tabIndex={-1} className="onb-title">Escolha o modelo</h1>
        <div className="onb-look-head">
          <p className="onb-sub">Um PDF no grupo <span className="onb-whole">perde-se.</span> <strong className="onb-whole">Este abre-se.</strong></p>
          {!all && rest.length > 0 && (
            <button type="button" className="onb-more" onClick={showAll}>Ver todos ({first.length + rest.length})</button>
          )}
        </div>
      </div>

      <div className="onb-look-shown">
        {/* A picture of what they get; tapping it, or the button, shows it whole. */}
        <div className="onb-look-phone" aria-hidden="true" onClick={() => setOpen(true)} style={{ background: template.colors.bg }}>
          {ready && <iframe src="/onboarding/preview" title="" tabIndex={-1} />}
        </div>
        <div className="onb-look-about">
          <p aria-live="polite"><strong>{template.name}</strong> {template.about}</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>Abrir o convite</button>
        </div>
      </div>

      <div role="radiogroup" aria-label="Modelo" onKeyDown={radioKeys} className="onb-looks">
        {(all ? [...first, ...rest] : first).map((t) => (
          <button key={t.id} ref={t.id === rest[0]?.id ? restRef : undefined} type="button" role="radio" aria-checked={t.id === chosen} tabIndex={radioTabIndex(t.id === chosen, false, true)} disabled={creating} className="onb-look-option" onClick={() => onChoose(t.id)}>
            <span className="onb-look-thumb">
              <img src={templateThumb(t.id)} alt="" width={330} height={330} decoding="async" />
              {t.id === chosen && <span className="onb-look-check"><Check size={14} strokeWidth={3} /></span>}
            </span>
            {t.name}
          </button>
        ))}
      </div>

      {open && <FullPreview save={save} onSave={onCreate} onClose={() => setOpen(false)} />}

      <div className="onb-actions">
        {/* With the buttons, which are always on the screen: the account mustn't come as a surprise. */}
        <p className="onb-last">Pode mudar depois.{visitor && " A seguir: a conta, grátis."}</p>
        <button type="button" className="btn btn-ghost onb-back" aria-label="Voltar" disabled={creating} onClick={onBack}><ArrowLeft size={18} /></button>
        <button type="button" className="btn btn-primary" disabled={creating} onClick={onCreate}>
          {creating ? <><Loader2 className="spin" size={18} /> A criar o convite…</> : save}
        </button>
      </div>
    </div>
  );
}
