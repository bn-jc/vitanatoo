"use client";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import { CUSTOMERS_STEP, EVERY_CUSTOMER, type CustomerFilter, type CustomerSort } from "@/lib/admin-customers";
import type { useAdminCustomers } from "@/hooks/admin/useAdminCustomers";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";
import CustomerRow from "./CustomerRow";
import { useLeave } from "./UnsavedGuard";
import { muted, rowButton, sectionTitle, srOnly } from "./admin-styles";

const FILTERS: { id: CustomerFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "no-plan", label: "Plano Grátis" },
  { id: "unpublished", label: "Por publicar" },
  { id: "unpaid-day", label: "Outro dia por pagar" },
];
const SORTS: { id: CustomerSort; label: string }[] = [
  { id: "newest", label: "Mais recentes" },
  { id: "event", label: "Próximo evento" },
  { id: "name", label: "Nome" },
];

/** /admin's customers: search, filters and order, and a row for each that opens. */
export default function CustomersSection({ list, siteHost, siteUrl, plans }: {
  list: ReturnType<typeof useAdminCustomers>;
  siteHost: string;
  siteUrl: string;
  plans: AdminPlan[] | null;
}) {
  const { page, query, loading, error } = list;
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  // The one customer whose account is being changed: never two at once, so a change can't go to the wrong one.
  const [changing, setChanging] = useState<string | null>(null);
  const leave = useLeave();
  // The last invitation moved, and whose row says so.
  const [move, setMove] = useState<{ invitationId: string; toId: string } | null>(null);
  // Where "Mostrar mais" was pressed: the keyboard goes on from the first one added.
  const [moreFrom, setMoreFrom] = useState<number | null>(null);
  const rowsRef = useRef<HTMLUListElement>(null);
  const customers = page?.customers ?? [];
  const rest = page ? page.matching - customers.length : 0;

  useEffect(() => {
    if (moreFrom === null) return;
    rowsRef.current?.children[moreFrom]?.querySelector("button")?.focus({ preventScroll: true });
  }, [moreFrom]);

  const change = (patch: Parameters<typeof list.change>[0]) => { setMove(null); setMoreFrom(null); list.change(patch); };

  const toggle = (id: string) => leave(open.has(id) ? id : "none", () => {
    if (changing === id) setChanging(null);
    setOpen((was) => { const now = new Set(was); if (!now.delete(id)) now.add(id); return now; });
    if (move?.toId === id) setMove(null);
  });

  // Starting on another customer closes the one being changed.
  const setAccountChanging = (id: string, on: boolean) => leave(on ? changing ?? "none" : id, () => setChanging(on ? id : null));

  // On to whoever has it now: the rest of handing it over is in their row.
  const moved = async (invitationId: string, toId: string) => {
    await list.reload(toId);
    setChanging(null);
    setOpen((was) => new Set(was).add(toId));
    setMove({ invitationId, toId });
  };

  const showMore = async () => {
    const from = customers.length;
    await list.more();
    setMoreFrom(from);
  };

  return (
    <section aria-labelledby="admin-list" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
      <h2 id="admin-list" style={sectionTitle}>Clientes</h2>
      {error && <AuthAlert message={error} />}
      {!page && !error && <p style={muted}>A carregar…</p>}
      {page?.total === 0 && <p style={muted}>Ainda não há clientes. Crie o primeiro acima.</p>}

      {page && page.total > 0 && (
        <>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <div className="input-wrap" style={{ flex: "1 1 16rem", minWidth: 0 }}>
              <Search className="input-icon" size={17} aria-hidden />
              <input type="search" className="input" style={{ minHeight: 44, paddingBlock: "0.5rem" }} aria-label="Procurar cliente" placeholder="Nome, número ou endereço" value={query.search} onChange={(e) => change({ search: e.target.value })} />
            </div>
            <div role="group" aria-label="Mostrar" style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {FILTERS.map((f) => (
                // "Plano Grátis" and one plan's customers never go together.
                <button key={f.id} type="button" className="admin-filter" aria-pressed={query.filter === f.id} onClick={() => change({ filter: f.id, ...(f.id === "no-plan" ? { plan: "" } : {}) })}>
                  {f.label} <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>{page.counts[f.id]}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="admin-list-options">
            <label>
              <span style={muted}>Plano</span>
              <select className="input" value={query.plan} disabled={!plans} onChange={(e) => change({ plan: e.target.value, ...(e.target.value && query.filter === "no-plan" ? { filter: "all" as const } : {}) })}>
                <option value="">Todos</option>
                {plans?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label>
              <span style={muted}>Ordenar por</span>
              <select className="input" value={query.sort} onChange={(e) => change({ sort: e.target.value as CustomerSort })}>
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>
          <p role="status" style={srOnly}>{page.matching === 1 ? "1 cliente" : `${page.matching} clientes`}</p>
          {customers.length > 0 ? (
            <ul ref={rowsRef} className="admin-rows" aria-busy={loading}>
              {customers.map((c) => <CustomerRow key={c.id} customer={c} siteHost={siteHost} siteUrl={siteUrl} plans={plans} onChanged={() => list.reload(c.id)} onInvitationMoved={moved}
                changing={changing === c.id} onChanging={(on) => setAccountChanging(c.id, on)} open={open.has(c.id)} onToggle={() => toggle(c.id)} received={move?.toId === c.id ? move.invitationId : null} />)}
            </ul>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <p style={{ ...muted, margin: 0 }}>Nenhum cliente encontrado.</p>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={() => change({ ...EVERY_CUSTOMER, sort: query.sort })}>Mostrar todos</button>
            </div>
          )}
          {rest > 0 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.35rem 1rem", flexWrap: "wrap" }}>
              <span style={{ ...muted, fontVariantNumeric: "tabular-nums" }}>{customers.length} de {page.matching}</span>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} aria-busy={loading} onClick={() => { if (!loading) void showMore(); }}>
                Mostrar mais {Math.min(rest, CUSTOMERS_STEP)}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
