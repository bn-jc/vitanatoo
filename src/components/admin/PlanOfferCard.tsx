"use client";
import { useState } from "react";
import { BadgePercent, Pencil, Plus } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";
import { OFFER_NAME_MAX_LENGTH, canHaveOffer, offerDay, offerPrice, offerProblem, offerState, offerToday, parseOffer, type PlanOffer } from "@/lib/plan-offer";
import { formatMeticais } from "@/lib/plans";
import { doneStyle, muted, primaryButton, rowButton, sectionTitle } from "./admin-styles";

type Draft = { name: string; from: string; until: string; prices: Record<string, string> };
const STATE_TEXT = { coming: "Marcada", running: "A decorrer", over: "Terminou" } as const;
const days = (o: Pick<PlanOffer, "from" | "until">) => o.from === o.until ? `Só a ${offerDay(o.from)}` : `De ${offerDay(o.from)} a ${offerDay(o.until)}`;

/**
 * /admin/planos: lower prices for some days, one offer at a time. It starts and
 * ends by itself, and the plans above keep their own prices throughout. Like
 * everything here it only shows until it's asked to change, and is confirmed.
 */
export default function PlanOfferCard({ plans, offer, disabled, onSave, onRemove }: {
  /** Those on sale: an offer on a hidden plan would show nowhere. */
  plans: AdminPlan[];
  offer: PlanOffer | null;
  /** Something else on the page is being changed. */
  disabled: boolean;
  onSave: (offer: PlanOffer) => Promise<string | null>;
  onRemove: () => Promise<string | null>;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmModalState | null>(null);
  const today = offerToday();
  const state = offer && offerState(offer, today);
  const current = offer && state !== "over" ? offer : null;
  const choices = plans.filter(canHaveOffer);
  const inOffer = (o: PlanOffer) => choices.flatMap((p) => { const price = offerPrice(p, o); return price === null ? [] : [{ plan: p, price }]; });

  const start = () => {
    setError(null);
    setDone(null);
    setDraft(current
      ? { name: current.name, from: current.from, until: current.until, prices: Object.fromEntries(Object.entries(current.prices).map(([id, price]) => [id, String(price)])) }
      : { name: "", from: today, until: "", prices: {} });
  };
  const run = async (action: () => Promise<string | null>, message: string) => {
    setSaving(true);
    const problem = await action();
    setSaving(false);
    setError(problem);
    if (problem) return;
    setDraft(null);
    setDone(message);
  };

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || saving) return;
    // Only the plans in the form: one hidden since isn't there to see.
    const parsed = parseOffer({ ...draft, prices: Object.fromEntries(choices.map((p) => [p.id, draft.prices[p.id] ?? ""])) });
    const problem = parsed.error ?? offerProblem(parsed.offer, choices, today);
    setError(problem);
    if (problem || !parsed.offer) return;
    const next = parsed.offer;
    setConfirm({
      show: true, tone: "primary", careful: true, icon: BadgePercent,
      title: current ? "Mudar a oferta?" : "Marcar esta oferta?",
      description: `"${next.name}". ${days(next)}. ${offerState(next, today) === "running" ? "Aparece já na página inicial" : "Aparece na página inicial no primeiro dia"} e acaba sozinha no fim do último.`,
      changes: inOffer(next).map(({ plan, price }) => ({ label: plan.name, from: `${formatMeticais(plan.price)} MZN`, to: `${formatMeticais(price)} MZN` })),
      confirmText: current ? "Mudar oferta" : "Marcar oferta",
      onConfirm: () => void run(() => onSave(next), "Guardada."),
    });
  };
  const askRemove = () => current && setConfirm({
    show: true, careful: true, icon: BadgePercent,
    title: state === "running" ? "Terminar a oferta agora?" : "Apagar esta oferta?",
    description: state === "running" ? "Os preços normais voltam já à página inicial." : "Não chega a começar. Os preços ficam como estão.",
    confirmText: state === "running" ? "Terminar já" : "Apagar oferta",
    onConfirm: () => void run(onRemove, state === "running" ? "Terminada." : "Apagada."),
  });
  const set = (values: Partial<Draft>) => setDraft((d) => d && { ...d, ...values });

  return (
    <section aria-labelledby="plan-offer" style={{ padding: "1rem", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.85rem" }}>
      <div>
        <h2 id="plan-offer" style={sectionTitle}>Oferta</h2>
        <p style={{ ...muted, margin: "0.25rem 0 0" }}>Preços mais baixos por uns dias, como no Dia dos Namorados. Começa e acaba sozinha, e os preços normais não mudam.</p>
      </div>
      {error && <AuthAlert message={error} />}
      {!draft && (
        <>
          {offer && state && (
            <div>
              <p style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>{offer.name} <span style={{ ...muted, fontWeight: 600, ...(state === "running" ? { color: "hsl(var(--ok))" } : {}) }}>· {STATE_TEXT[state]}</span></p>
              <p style={{ ...muted, margin: "0.15rem 0 0" }}>{days(offer)}</p>
              {current && inOffer(current).map(({ plan, price }) => (
                <p key={plan.id} style={{ margin: "0.35rem 0 0", fontSize: "0.9rem", fontVariantNumeric: "tabular-nums" }}>{plan.name}: <strong>{formatMeticais(price)} MZN</strong> em vez de {formatMeticais(plan.price)}</p>
              ))}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={disabled || saving || choices.length === 0} onClick={start}>{current ? <><Pencil size={15} /> Mudar oferta</> : <><Plus size={15} /> Nova oferta</>}</button>
            {current && <button type="button" className="admin-text-button" disabled={disabled || saving} onClick={askRemove}>{state === "running" ? "Terminar já" : "Apagar oferta"}</button>}
            <span role="status" style={doneStyle}>{done ?? ""}</span>
          </div>
        </>
      )}
      {draft && (
        <form noValidate onSubmit={ask} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div className="field">
            <label className="label" htmlFor="offer-name">Nome da oferta</label>
            <input id="offer-name" className="input" autoComplete="off" maxLength={OFFER_NAME_MAX_LENGTH} placeholder="Dia dos Namorados" disabled={saving} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))" }}>
            {([["from", "Primeiro dia"], ["until", "Último dia"]] as const).map(([key, label]) => (
              <div key={key} className="field">
                <label className="label" htmlFor={`offer-${key}`}>{label}</label>
                <input id={`offer-${key}`} type="date" className="input" disabled={saving} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} />
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))" }}>
            {choices.map((p) => (
              <div key={p.id} className="field">
                <label className="label" htmlFor={`offer-price-${p.id}`}>{p.name} (MZN)</label>
                <input id={`offer-price-${p.id}`} className="input" inputMode="numeric" autoComplete="off" disabled={saving} aria-describedby={`offer-hint-${p.id}`}
                  value={draft.prices[p.id] ?? ""} onChange={(e) => set({ prices: { ...draft.prices, [p.id]: e.target.value.replace(/[^\d]/g, "") } })} />
                <div id={`offer-hint-${p.id}`} style={{ ...muted, fontSize: "0.8rem", marginTop: "0.35rem" }}>Normal: {formatMeticais(p.price)}. Vazio: sem oferta.</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={saving}>{saving ? "A guardar…" : "Guardar oferta"}</button>
            <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={saving} onClick={() => { setError(null); setDraft(null); }}>Cancelar</button>
          </div>
        </form>
      )}
      <Portal><ConfirmModal confirmModal={confirm} onCancel={() => setConfirm(null)} /></Portal>
    </section>
  );
}
