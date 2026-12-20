"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Heart, Plus, ChevronRight, User, LogOut, Shield } from "lucide-react";
import { getInvitations, type InvitationListItem } from "@/lib/invitations";
import { getCurrentUser, logoutUser } from "@/lib/users";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitationNames } from "@/lib/couple-names";

/**
 * A user can own several invitations (e.g. a two-day wedding). With zero,
 * this routes to the one-time onboarding wizard (install-time only). With
 * one or more, this always shows the full list — even a single invitation
 * — so the owner can always see everything they have and always has a
 * visible way to create another one (`/dashboard/new`, not `/onboarding`,
 * which never runs again after the first invitation exists).
 */
export default function DashboardHome() {
  const router = useRouter();
  const [invitations, setInvitations] = useState<InvitationListItem[] | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }

      const invs = await getInvitations();
      // An admin with no invitations of their own goes to the customers' ones.
      if (invs.length === 0) {
        router.replace(user.isAdmin ? "/admin" : "/onboarding");
      } else {
        setIsAdmin(!!user.isAdmin);
        setInvitations(invs);
      }
    }
    load();
  }, [router]);

  const logout = async () => {
    await logoutUser();
    router.push("/login");
  };

  if (!invitations) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1.5rem", background: "hsl(var(--bg))" }}>
        <div className="brand-icon spin" style={{ width: "4rem", height: "4rem" }}>
          <Heart fill="white" color="white" size={24} />
        </div>
        <p style={{ color: "hsl(var(--fg2))", fontWeight: 600 }}>A carregar...</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", padding: "2rem 1.25rem" }}>
      <main style={{ maxWidth: 640, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 700, margin: 0 }}>
            Os Seus Convites
          </h1>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {isAdmin && (
              <Link href="/admin" className="btn btn-ghost btn-sm">
                <Shield size={15} /> Clientes
              </Link>
            )}
            <Link href="/dashboard/profile" className="btn btn-ghost btn-sm">
              <User size={15} /> Conta
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              <LogOut size={15} /> Sair
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {invitations.map(inv => (
            <Link
              key={inv.id}
              href={`/dashboard/${inv.id}`}
              className="glass hover-scale"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                padding: "1.25rem 1.5rem",
                borderRadius: "1.25rem",
                textDecoration: "none",
                color: "hsl(var(--fg))",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.3rem" }}>
                  <span style={{ fontFamily: "var(--serif)", fontWeight: 700, fontSize: "1.1rem" }}>
                    {inv.title?.trim() || invitationNames(inv, "bride-first")}
                  </span>
                  <span style={{
                    fontSize: "0.7rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "999px",
                    background: inv.status === "PUBLISHED" ? "hsl(var(--ok) / 0.15)" : "hsl(var(--border)/0.5)",
                    color: inv.status === "PUBLISHED" ? "hsl(var(--ok))" : "hsl(var(--fg2))",
                  }}>
                    {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
                  {formatDateBeautifully(inv.eventDate)}
                </p>
                {inv.guestStats && (
                  <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>
                    {inv.guestStats.total === 0 ? "Ainda sem convidados" : (
                      <>
                        <strong style={{ color: "hsl(var(--ok))" }}>{inv.guestStats.confirmed}/{inv.guestStats.total} confirmados</strong>
                        {inv.guestStats.pending > 0 && ` · ${inv.guestStats.pending} ${inv.guestStats.pending === 1 ? "pendente" : "pendentes"}`}
                      </>
                    )}
                  </p>
                )}
              </div>
              <ChevronRight size={20} style={{ color: "hsl(var(--fg2))", flexShrink: 0 }} />
            </Link>
          ))}

          <Link
            href="/dashboard/new"
            className="btn btn-ghost"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              padding: "1.1rem 1.5rem",
              borderRadius: "1.25rem",
              border: "1px dashed hsl(var(--border))",
              textDecoration: "none",
            }}
          >
            <Plus size={18} /> Criar Novo Convite
          </Link>
        </div>
      </main>
    </div>
  );
}
