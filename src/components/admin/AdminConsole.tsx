"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, UserPlus, X } from "lucide-react";
import { useAdminCustomers } from "@/hooks/admin/useAdminCustomers";
import { useAdminPlans } from "@/hooks/admin/useAdminPlans";
import ThemeToggle from "@/components/ui/ThemeToggle";
import CreateCustomerForm from "./CreateCustomerForm";
import CustomersSection from "./CustomersSection";
import UnsavedGuard, { useLeave } from "./UnsavedGuard";
import { muted, pageTitle, rowButton } from "./admin-styles";

/** /admin signed in: the customers, and creating one. */
export default function AdminConsole(props: { siteHost: string; siteUrl: string }) {
  return <UnsavedGuard><Console {...props} /></UnsavedGuard>;
}

function Console({ siteHost, siteUrl }: { siteHost: string; siteUrl: string }) {
  const leave = useLeave();
  const router = useRouter();
  const list = useAdminCustomers({ onSignedOut: () => router.refresh() });
  const plans = useAdminPlans();
  // Null until the button is used: then the form is only open with no customers yet.
  const [createOpen, setCreateOpen] = useState<boolean | null>(null);
  const creating = createOpen ?? list.page?.total === 0;

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
  };

  return (
    <>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={pageTitle}>Administração</h1>
          <p style={{ ...muted, margin: "0.25rem 0 0" }}>{siteHost}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-ghost btn-sm" style={rowButton} aria-expanded={creating} aria-controls="admin-create" onClick={() => leave(creating ? "create" : "none", () => setCreateOpen(!creating))}>
            {creating ? <X size={16} /> : <UserPlus size={16} />} {creating ? "Fechar" : "Criar cliente"}
          </button>
          <Link href="/admin/planos" className="btn btn-ghost btn-sm" style={rowButton}>Planos</Link>
          <Link href="/admin/integracoes" className="btn btn-ghost btn-sm" style={rowButton}>Integrações</Link>
          <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={signOut}><LogOut size={16} /> Sair</button>
          <ThemeToggle />
        </div>
      </header>

      {creating && <CreateCustomerForm id="admin-create" siteHost={siteHost} siteUrl={siteUrl} focus={createOpen === true} onCreated={() => { setCreateOpen(true); void list.reload(); }} />}

      <CustomersSection list={list} siteHost={siteHost} siteUrl={siteUrl} plans={plans.plans} />
    </>
  );
}
