"use client";
import { useRef, useState } from "react";
import { Tag } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { FREE_GUEST_LIMIT, eventGuestLimit, extraDateProblem, formatMeticais, formatPlanPrice, planEventProblem } from "@/lib/plans";
import { invitationType } from "@/lib/invitation-types";
import { customerLabel, type AdminCustomer, type AdminInvitation } from "@/lib/admin-customers";
import { setEventPlan, type AdminPlan } from "@/hooks/admin/useAdminPlans";
import { useUnsaved } from "./UnsavedGuard";
import { doneStyle, muted, primaryButton, problemStyle, rowButton } from "./admin-styles";

/** How the picker tells "another date of that invitation" from a plan. */
const DATE_OF = "date:";

/**
 * One event's plan in /admin: what it has and how many of its people are used,
 * and a form to give it the plan that was paid for, more people, or to make it
 * a paid extra date of another invitation of the same event. Nothing changes
 * until it's saved and confirmed against what it has now. One that already has
 * a plan can only be changed with "Alterar conta" on.
 */
export default function InvitationPlan({ invitation: inv, titleOf, owner, plans, changing, onChanged }: {
  invitation: AdminInvitation;
  titleOf: (inv: AdminInvitation) => string;
  owner: AdminCustomer;
  /** Every plan, to pick from; null while they load. */
  plans: AdminPlan[] | null;
  /** "Alterar conta" is on. */
  changing: boolean;
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [extra, setExtra] = useState("");
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const allowed = changing || !inv.planId;
  // "Concluir" with the form open: it closes too, unless it's being saved.
  if (open && !allowed && !saving) setOpen(false);

  const plan = plans?.find((p) => p.id === inv.planId);
  const limit = plan ? eventGuestLimit(plan, inv.extraGuests) : null;
  const main = owner.invitations.find((i) => i.id === inv.extraDateOfId);
  const otherDates = owner.invitations.filter((i) => i.extraDateOfId === inv.id && i.planId).length;
  const mains = owner.invitations.filter((i) => i.planId && !extraDateProblem(i, inv, otherDates > 0));
  // One it already has stays in the list whatever its type, so the picker can show it.
  const choices = plans?.filter((p) => p.id === inv.planId || !planEventProblem(p, invitationType(inv))) ?? [];
  const picked = plans?.find((p) => p.id === value);
  const current = main?.planId ? DATE_OF + main.id : inv.planId ?? "";

  const start = () => { setValue(current); setExtra(inv.extraGuests ? String(inv.extraGuests) : ""); setError(null); setSaved(false); setOpen(true); };
  const close = () => { setOpen(false); requestAnimationFrame(() => (openerRef.current ?? lineRef.current)?.focus()); };

  const extraGuests = picked && picked.guestLimit !== null ? Number(extra.replace(/\s/g, "") || 0) : 0;
  const changed = value !== current || (!!picked && extraGuests !== inv.extraGuests);
  useUnsaved(owner.id, open && changed);
  const newMain = value.startsWith(DATE_OF) ? owner.invitations.find((i) => i.id === value.slice(DATE_OF.length)) : undefined;
  const newPlan = newMain ? plans?.find((p) => p.id === newMain.planId) : picked;
  const planText = (name: string | undefined, of?: AdminInvitation) => `${name ?? "Com plano"}${of ? `, outra data de "${titleOf(of)}"` : ""}`;
  const limitText = (n: number | null) => n === null ? "Sem limite" : `Até ${formatMeticais(n)}`;

  const ask = () => {
    if (!Number.isInteger(extraGuests) || extraGuests < 0) { setError("Escreva as pessoas a mais em número, ou deixe vazio."); return; }
    setError(null);
    setAsking(true);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    const problem = await setEventPlan(inv.id, value.startsWith(DATE_OF)
      ? { extraDateOfId: value.slice(DATE_OF.length) }
      : { planId: value || null, extraGuests });
    if (problem) setError(problem);
    else {
      await onChanged();
      setSaved(true);
      close();
    }
    setSaving(false);
  };

  const people = limit === null
    ? `${formatMeticais(inv.people)} ${inv.people === 1 ? "pessoa" : "pessoas"}`
    : `${formatMeticais(inv.people)} de ${formatMeticais(limit)} pessoas`;
  const line = !inv.planId ? `Grátis${main ? `, outro dia de "${titleOf(main)}" por pagar` : ""}` : [
    plan?.name ?? "Com plano",
    main && `outra data de "${titleOf(main)}"`,
    otherDates > 0 && `com mais ${otherDates} ${otherDates === 1 ? "data" : "datas"}`,
  ].filter(Boolean).join(", ");

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.35rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: "0.75rem" }}>
        <span ref={lineRef} tabIndex={-1} style={{ ...muted, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere", outline: "none" }}>
          <span style={{ fontWeight: 600, color: "hsl(var(--fg))" }}>{line}</span>{` · ${people}`}
        </span>
        {!open && allowed && <button ref={openerRef} type="button" className={inv.planId ? "admin-text-button" : "btn btn-primary btn-sm"} style={inv.planId ? { paddingLeft: 0 } : { ...rowButton, ...primaryButton }} disabled={plans === null} aria-label={`${inv.planId ? "Mudar plano" : "Dar plano"} de "${titleOf(inv)}"`} onClick={start}>{inv.planId ? "Mudar plano" : "Dar plano"}</button>}
        {!open && saved && <span role="status" style={doneStyle}>Guardado.</span>}
      </div>
      {open && (
        <form style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem", maxWidth: "30rem", paddingBottom: "0.5rem" }}
          onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <label style={{ display: "grid", gap: "0.3rem" }}>
            <span style={muted}>Plano deste evento</span>
            <select className="input" autoFocus style={{ minHeight: 44, padding: "0.4rem 1rem", fontSize: "0.9rem", textOverflow: "ellipsis" }} value={value} disabled={saving} onChange={(e) => { setValue(e.target.value); setError(null); }}>
              <option value="">Grátis (sem plano pago)</option>
              {choices.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.offerPrice ? `${formatMeticais(p.offerPrice)} MZN em oferta` : `${formatPlanPrice(p)} MZN`}{p.guestLimit === null ? "" : ` · ${formatMeticais(p.guestLimit)} pessoas`}</option>)}
              {mains.map((m) => <option key={m.id} value={DATE_OF + m.id}>Outra data de &quot;{titleOf(m)}&quot;</option>)}
            </select>
          </label>
          {picked && picked.guestLimit !== null && (
            <label style={{ display: "grid", gap: "0.3rem" }}>
              <span style={muted}>Pessoas a mais que pagou</span>
              <input className="input" inputMode="numeric" style={{ minHeight: 44, padding: "0.4rem 1rem", fontSize: "0.9rem", maxWidth: "10rem" }} placeholder="0" value={extra} disabled={saving} onChange={(e) => { setExtra(e.target.value); setError(null); }} />
            </label>
          )}
          {value.startsWith(DATE_OF) && <p style={{ ...muted, margin: 0 }}>Fica com o mesmo plano e o mesmo número de pessoas do convite principal, contadas à parte.</p>}
          {otherDates > 0 && <p style={{ ...muted, margin: 0 }}>{otherDates === 1 ? "A outra data deste evento muda também." : "As outras datas deste evento mudam também."}</p>}
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={saving || !changed}>
              {saving ? "A guardar…" : value || !inv.planId ? "Guardar plano" : "Retirar plano"}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={saving} onClick={close}>Cancelar</button>
          </div>
          {error && <p role="alert" style={problemStyle}>{error}</p>}
        </form>
      )}
      <Portal>
        <ConfirmModal onCancel={() => setAsking(false)} confirmModal={value ? {
          show: asking,
          tone: "primary",
          careful: true,
          icon: Tag,
          title: inv.planId ? "Mudar o plano?" : "Dar este plano?",
          description: `"${titleOf(inv)}", de ${customerLabel(owner)}.${inv.planId ? "" : " Dê o plano só depois de receber o pagamento."}`,
          changes: [
            { label: "Plano", from: inv.planId ? planText(plan?.name, main) : "Grátis", to: planText(newPlan?.name, newMain) },
            { label: "Pessoas", from: limitText(inv.planId ? limit : FREE_GUEST_LIMIT), to: limitText(newPlan ? eventGuestLimit(newPlan, newMain ? newMain.extraGuests : extraGuests) : null) },
          ].filter((change) => change.from !== change.to),
          note: otherDates > 0 ? (otherDates === 1 ? "A outra data deste evento muda também." : "As outras datas deste evento mudam também.") : undefined,
          confirmText: inv.planId ? "Mudar plano" : "Dar plano",
          onConfirm: () => void save(),
        } : {
          show: asking,
          icon: Tag,
          title: "Retirar o plano?",
          description: `"${titleOf(inv)}" passa ao plano Grátis: a Vitana deixa de enviar mensagens por ele.${otherDates > 0 ? " As outras datas do evento também." : ""} O que já está publicado continua no ar.`,
          confirmText: "Retirar plano",
          onConfirm: () => void save(),
        }} />
      </Portal>
    </div>
  );
}
