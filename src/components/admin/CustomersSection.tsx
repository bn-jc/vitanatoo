"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import { matchesFilter, matchesSearch, type AdminCustomer, type CustomerFilter } from "@/lib/admin-customers";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";
import CustomerRow from "./CustomerRow";
import { muted, rowButton, srOnly } from "./admin-styles";

const FILTERS: { id: CustomerFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "no-plan", label: "Sem plano" },
  { id: "unpublished", label: "Por publicar" },
];

/** /admin's customers: search, filters, and a row for each that opens. */
export default function CustomersSection({ customers, total, error, siteHost, siteUrl, plans, onPlanChanged, onPhonesChanged, onInvitationMoved }: {
  /** Null while they load. */
  customers: AdminCustomer[] | null;
  /** How many there are in all: the list only has the newest. */
  total: number;
  error: string | null;
  siteHost: string;
  siteUrl: string;
  plans: AdminPlan[] | null;
  onPlanChanged: () => Promise<void>;
  onPhonesChanged: () => Promise<void>;
  onInvitationMoved: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CustomerFilter>("all");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  // The last invitation moved, and whose row says so.
  const [move, setMove] = useState<{ invitationId: string; toId: string } | null>(null);
  const found = customers?.filter((c) => matchesSearch(c, search)) ?? [];
  // Whoever just got an invitation stays in sight, even if the search or filter would leave them out.
  const shown = customers?.filter((c) => c.id === move?.toId || (matchesSearch(c, search) && matchesFilter(c, filter))) ?? [];

  const toggle = (id: string) => {
    setOpen((was) => { const now = new Set(was); if (!now.delete(id)) now.add(id); return now; });
    if (move?.toId === id) setMove(null);
  };

  // On to whoever has it now: the rest of handing it over is in their row.
  const moved = async (invitationId: string, toId: string) => {
    await onInvitationMoved();
    setOpen((was) => new Set(was).add(toId));
    setMove({ invitationId, toId });
  };

  return (
    <section aria-labelledby="admin-list" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
      <h2 id="admin-list" style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: 0 }}>Clientes</h2>
      {error && <AuthAlert message={error} />}
      {customers === null && !error && <p style={muted}>A carregar…</p>}
      {customers?.length === 0 && <p style={muted}>Ainda não há clientes. Crie o primeiro acima.</p>}

      {customers && customers.length > 0 && (
        <>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <div className="input-wrap" style={{ flex: "1 1 16rem", minWidth: 0 }}>
              <Search className="input-icon" size={17} aria-hidden />
              <input type="search" className="input" style={{ minHeight: 44, paddingBlock: "0.5rem" }} aria-label="Procurar cliente" placeholder="Nome, número ou endereço" value={search} onChange={(e) => { setSearch(e.target.value); setMove(null); }} />
            </div>
            <div role="group" aria-label="Mostrar" style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {FILTERS.map((f) => (
                <button key={f.id} type="button" className="admin-filter" aria-pressed={filter === f.id} onClick={() => { setFilter(f.id); setMove(null); }}>
                  {f.label} <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>{found.filter((c) => matchesFilter(c, f.id)).length}</span>
                </button>
              ))}
            </div>
          </div>
          {total > customers.length && (
            <p style={{ ...muted, margin: 0 }}>A lista e a pesquisa só têm os {customers.length} clientes mais recentes, de {total}.</p>
          )}
          <p role="status" style={srOnly}>{shown.length === 1 ? "1 cliente" : `${shown.length} clientes`}</p>
          {shown.length > 0 ? (
            <ul className="admin-rows">
              {shown.map((c) => <CustomerRow key={c.id} customer={c} customers={customers} siteHost={siteHost} siteUrl={siteUrl} plans={plans} onPlanChanged={onPlanChanged} onPhonesChanged={onPhonesChanged} onInvitationMoved={moved}
                open={open.has(c.id)} onToggle={() => toggle(c.id)} received={move?.toId === c.id ? move.invitationId : null} />)}
            </ul>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <p style={{ ...muted, margin: 0 }}>Nenhum cliente encontrado.</p>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={() => { setSearch(""); setFilter("all"); }}>Mostrar todos</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
