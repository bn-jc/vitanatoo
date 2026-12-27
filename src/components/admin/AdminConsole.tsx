"use client";
import { useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { LogOut, UserPlus, X } from "lucide-react";
import { useAdminCustomers } from "@/hooks/admin/useAdminCustomers";
import { useAdminPlans } from "@/hooks/admin/useAdminPlans";
import CreateCustomerForm from "./CreateCustomerForm";
import CustomersSection from "./CustomersSection";
import PlansSection from "./PlansSection";
import { muted, primaryButton, rowButton } from "./admin-styles";

/** /admin signed in: the customers, creating one, and the price plans. */
export default function AdminConsole({ siteHost, siteUrl }: { siteHost: string; siteUrl: string }) {
  const router = useRouter();
  const list = useAdminCustomers({ onSignedOut: () => router.refresh() });
  const plans = useAdminPlans();
  // Null until the button is used: then the form is only open with no customers yet.
  const [createOpen, setCreateOpen] = useState<boolean | null>(null);
  const [plansOpen, setPlansOpen] = useState(false);
  const creating = createOpen ?? list.customers?.length === 0;

  // A customer's plan changed: their row and the plans' customer counts.
  const onPlanChanged = async () => { plans.reload(); await list.reload(); };

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
  };

  return (
    <main style={{ width: "100%", maxWidth: 960, margin: "0 auto", padding: "2rem 0 4rem", position: "relative", zIndex: 1, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1.5rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.9rem", fontWeight: 700, margin: 0 }}>Administração</h1>
          <p style={{ ...muted, margin: "0.25rem 0 0" }}>{siteHost}</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button type="button" className={`btn btn-sm ${creating ? "btn-ghost" : "btn-primary"}`} style={creating ? rowButton : { ...rowButton, ...primaryButton }} aria-expanded={creating} aria-controls="admin-create" onClick={() => setCreateOpen(!creating)}>
            {creating ? <X size={16} /> : <UserPlus size={16} />} {creating ? "Fechar" : "Criar cliente"}
          </button>
          {/* Open before the link scrolls there, or the page isn't long enough yet. */}
          <a href="#admin-plans" className="btn btn-ghost btn-sm" style={rowButton} onClick={() => flushSync(() => setPlansOpen(true))}>Planos</a>
          <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={signOut}><LogOut size={16} /> Sair</button>
        </div>
      </header>

      {creating && <CreateCustomerForm id="admin-create" siteHost={siteHost} siteUrl={siteUrl} focus={createOpen === true} onCreated={() => { setCreateOpen(true); void list.reload(); }} />}

      <CustomersSection customers={list.customers} total={list.total} error={list.error} siteHost={siteHost} siteUrl={siteUrl}
        plans={plans.plans} onPlanChanged={onPlanChanged} onPhonesChanged={list.reload} onInvitationMoved={list.reload} />

      <PlansSection admin={plans} open={plansOpen} onToggle={() => setPlansOpen(!plansOpen)} />
    </main>
  );
}
