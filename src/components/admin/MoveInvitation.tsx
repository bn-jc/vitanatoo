"use client";
import { useState } from "react";
import { ArrowRightLeft, Search } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";
import { useCustomerPicker } from "@/hooks/admin/useCustomerPicker";
import { customerLabel, formatPhone, hasPlan, hasPlanAfterMove, moveProblem, planLabel, type AdminCustomer, type AdminInvitation } from "@/lib/admin-customers";
import { useUnsaved } from "./UnsavedGuard";
import { muted, primaryButton, problemStyle, rowButton, warnStyle } from "./admin-styles";

/** How many customers to pick from before typing. */
const SHOWN = 5;

/**
 * "Mover para outro cliente" on an invitation in /admin: find whose account it
 * goes to, see at once whether it will have a plan there, then confirm.
 */
export default function MoveInvitation({ invitation: inv, title, owner, plans, onMoved }: {
  invitation: AdminInvitation;
  title: string;
  owner: AdminCustomer;
  plans: AdminPlan[] | null;
  /** Told whose it is now, once it's done. */
  onMoved: (toId: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  // Closed with Cancelar: the keyboard goes back to the button that opened it.
  const [cancelled, setCancelled] = useState(false);
  const [search, setSearch] = useState("");
  const [to, setTo] = useState<AdminCustomer | null>(null);
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { page, error: listError } = useCustomerPicker({ search, not: owner.id, take: SHOWN, active: open });
  const found = page?.customers ?? [];
  // Whoever is picked stays in sight whatever is typed after.
  const shown = to && !found.some((c) => c.id === to.id) ? [to, ...found] : found;
  const more = page ? page.matching - found.length : 0;

  const problem = to ? moveProblem(to) : null;
  const published = inv.status === "PUBLISHED";
  const noPlan = to && !problem && !hasPlanAfterMove(to, plans, inv)
    ? published
      ? `O convite fica no plano Grátis na conta de ${customerLabel(to)}. Continua publicado, mas a Vitana não envia mensagens por ele até lhe dar um plano.`
      : `O convite fica no plano Grátis na conta de ${customerLabel(to)}: a Vitana não envia mensagens por ele até lhe dar um plano.`
    : undefined;

  useUnsaved(owner.id, open && !!to);

  const cancel = () => { setOpen(false); setCancelled(true); setSearch(""); setTo(null); setError(null); };

  const move = async () => {
    if (!to || moving) return;
    setMoving(true);
    setError(null);
    const res = await fetch(`/api/admin/invitations/${inv.id}/move`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ customerId: to.id }),
    }).catch(() => null);
    if (res?.ok) await onMoved(to.id);
    else setError((await res?.json().catch(() => null))?.error ?? "Ocorreu um erro de rede.");
    setMoving(false);
  };

  if (!open) return <button type="button" className="admin-text-button" style={{ paddingLeft: 0 }} autoFocus={cancelled} onClick={() => setOpen(true)}>Mover para outro cliente</button>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem", width: "100%", maxWidth: "30rem", paddingTop: "0.5rem" }}>
      {page?.total === 0 ? (
        <p style={{ ...muted, margin: 0 }}>Ainda não há outro cliente. Crie primeiro a conta dele, em Criar cliente.</p>
      ) : (
        <>
          <label htmlFor={`move-${inv.id}`} style={muted}>Mover para a conta de</label>
          <div className="input-wrap">
            <Search className="input-icon" size={17} aria-hidden />
            <input id={`move-${inv.id}`} type="search" className="input" autoFocus style={{ minHeight: 44, paddingBlock: "0.5rem" }} placeholder="Nome, número ou endereço" autoComplete="off"
              value={search} disabled={moving} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {shown.length > 0 && (
            <div role="radiogroup" aria-label="Cliente que recebe o convite" className="admin-pick">
              {shown.map((c) => (
                <label key={c.id} className="admin-pick-option">
                  <input type="radio" name={`move-to-${inv.id}`} value={c.id} checked={c.id === to?.id} disabled={moving} onChange={() => { setTo(c); setError(null); }} />
                  <span style={{ minWidth: 0 }}>
                    <span style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{customerLabel(c)}</span>{" "}
                    <span style={{ ...muted, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{formatPhone(c.phone)}</span>
                  </span>
                  <span style={{ ...muted, textAlign: "right", ...(hasPlan(c) || c.isAdmin ? {} : { color: "hsl(var(--warn))", fontWeight: 600 }) }}>{planLabel(c, plans)}</span>
                </label>
              ))}
            </div>
          )}
          <p role="status" style={{ ...muted, margin: 0 }}>
            {!page ? (listError ? "" : "A carregar…") : page.matching === 0 ? "Nenhum cliente encontrado." : more > 0 ? `E mais ${more}. Escreva para encontrar.` : ""}
          </p>
        </>
      )}
      <div aria-live="polite">
        {problem ? <p style={problemStyle}>{problem}</p> : noPlan ? <p style={warnStyle}>{noPlan}</p> : null}
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {page?.total !== 0 && (
          // Never disabled while it moves: that would drop the keyboard's place.
          <button type="button" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={!to || !!problem} aria-busy={moving} onClick={() => { if (!moving) setAsking(true); }}>
            {moving ? "A mover…" : "Mover convite"}
          </button>
        )}
        <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={moving} onClick={cancel}>Cancelar</button>
      </div>
      {(error ?? listError) && <p role="alert" style={problemStyle}>{error ?? listError}</p>}
      <Portal>
        <ConfirmModal onCancel={() => setAsking(false)} confirmModal={to ? {
          show: asking,
          tone: "primary",
          careful: true,
          icon: ArrowRightLeft,
          title: "Mover o convite?",
          description: `"${title}" passa para a conta de ${customerLabel(to)}, com os convidados, as mesas, as mensagens e as fotos. Deixa de aparecer na conta de ${customerLabel(owner)}. Os links já enviados continuam a funcionar.`,
          changes: [{ label: "Conta", from: `${customerLabel(owner)}, ${formatPhone(owner.phone)}`, to: `${customerLabel(to)}, ${formatPhone(to.phone)}` }],
          note: noPlan,
          confirmText: "Mover",
          onConfirm: () => void move(),
        } : null} />
      </Portal>
    </div>
  );
}
