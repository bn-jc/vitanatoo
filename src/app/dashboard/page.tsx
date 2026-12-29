"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Heart, LogOut, Shield, User } from "lucide-react";
import { getInvitations, type InvitationListItem } from "@/lib/invitations";
import UnsavedInvitation from "@/components/dashboard/UnsavedInvitation";
import { getCurrentUser, logoutUser } from "@/lib/users";
import { greeting, sortInvitations, summaryLine } from "@/lib/dashboard-home";
import { useDashboardHomePrefs } from "@/hooks/useDashboardHomePrefs";
import InvitationCard from "@/components/dashboard/home/InvitationCard";
import NewInvitationTile from "@/components/dashboard/home/NewInvitationTile";
import InvitationRow from "@/components/dashboard/home/InvitationRow";
import HomeToolbar from "@/components/dashboard/home/HomeToolbar";
import { invitationLook } from "@/components/dashboard/home/invitationLook";
import ThemeToggle from "@/components/ui/ThemeToggle";

/**
 * A user can own several invitations (e.g. a two-day wedding). With zero,
 * this routes to the one-time onboarding wizard (install-time only). With
 * one or more, this always shows the full list — even a single invitation
 * — so the owner can always see everything they have and always has a
 * visible way to create another one (`/dashboard/new`, not `/onboarding`,
 * which never runs again after the first invitation exists). Each
 * invitation is drawn in its own template's colours and cover photo, as a
 * card (InvitationCard) or a compact row (InvitationRow), in the order the
 * owner chooses (HomeToolbar; both remembered on this device).
 */
export default function DashboardHome() {
  const router = useRouter();
  const [invitations, setInvitations] = useState<InvitationListItem[] | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [helping, setHelping] = useState(false);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const { view, sort, setView, setSort } = useDashboardHomePrefs();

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
        setHelping(!!user.actingAdmin);
        setFirstName(user.name?.trim().split(/\s+/)[0] || null);
        setInvitations(invs);
      }
    }
    load();
  }, [router]);

  const ordered = useMemo(
    () => (invitations ? sortInvitations(invitations, sort, (inv) => invitationLook(inv).heading, now) : null),
    [invitations, sort, now],
  );

  const logout = async () => {
    await logoutUser();
    router.push("/login");
  };

  return (
    <div className="dh-page">
      <style dangerouslySetInnerHTML={{ __html: DASHBOARD_HOME_CSS }} />
      <main className="dh-main">
        <header className="dh-top">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem", fontWeight: 700, letterSpacing: "-0.01em" }}>
            <span className="brand-icon" style={{ width: "2.1rem", height: "2.1rem", borderRadius: "0.7rem" }} aria-hidden>
              <Heart fill="white" color="white" size={15} />
            </span>
            Vitana
          </span>
          <nav aria-label="Conta" style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
            <ThemeToggle />
            {isAdmin && (
              <Link href="/admin" className="btn btn-ghost btn-sm">
                <Shield size={15} aria-hidden /> Clientes
              </Link>
            )}
            <Link href="/dashboard/profile" className="btn btn-ghost btn-sm">
              <User size={15} aria-hidden /> Conta
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              <LogOut size={15} aria-hidden /> Sair
            </button>
          </nav>
        </header>

        <section className="dh-hello" aria-live="polite">
          <h1 className="dh-title">
            {greeting(now)}{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="dh-sub">
            {ordered ? summaryLine(ordered.map((i) => i.eventDate), now) : "A carregar os seus convites…"}
          </p>
          <span className="sr-only">Os Seus Convites</span>
        </section>

        {!ordered ? (
          <div className="dh-grid" aria-hidden>
            {[0, 1].map((i) => (
              <div key={i} className="dh-skeleton">
                <div className="dh-skel-cover" />
                <div style={{ padding: "1.1rem 1.25rem", display: "grid", gap: "0.6rem" }}>
                  <div className="dh-skel-line" style={{ width: "60%" }} />
                  <div className="dh-skel-line" style={{ width: "40%" }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Not into a customer's account from an admin's browser. */}
            {!helping && <UnsavedInvitation />}
            {ordered.length > 1 && <HomeToolbar view={view} sort={sort} onView={setView} onSort={setSort} />}
            {view === "list" ? (
              <div style={{ display: "grid", gap: "1.25rem" }}>
                <ul className="dh-list">
                  {ordered.map((inv) => <InvitationRow key={inv.id} inv={inv} now={now} />)}
                </ul>
                <NewInvitationTile index={0} />
              </div>
            ) : (
              <div className="dh-grid">
                {ordered.map((inv, i) => <InvitationCard key={inv.id} inv={inv} index={i} now={now} />)}
                <NewInvitationTile index={ordered.length} />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

const DASHBOARD_HOME_CSS = `
.dh-unsaved { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; margin-bottom: 1.25rem; padding: 1rem 1.25rem; border-radius: 1.1rem; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); }
.dh-unsaved p { min-width: 0; overflow-wrap: anywhere; }
.dh-unsaved div { display: flex; flex-wrap: wrap; gap: 0.6rem; }
.dh-unsaved .btn { width: auto; min-height: 44px; }
.dh-page {
  min-height: 100vh;
  background:
    radial-gradient(60rem 30rem at 100% -10%, hsl(var(--p) / 0.07), transparent 60%),
    radial-gradient(50rem 28rem at -10% 0%, hsl(var(--p2) / 0.06), transparent 55%),
    hsl(var(--bg));
}
.dh-main { max-width: 1040px; margin: 0 auto; padding: 1.25rem 1.25rem 4rem; }
.dh-top { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
.dh-hello { margin: clamp(2rem, 6vw, 3.5rem) 0 clamp(1.5rem, 4vw, 2.25rem); }
.dh-title {
  margin: 0; font-family: var(--serif); font-weight: 700; letter-spacing: -0.02em;
  font-size: clamp(2rem, 6.5vw, 3.1rem); line-height: 1.08; text-wrap: balance; overflow-wrap: anywhere;
}
.dh-sub { margin: 0.6rem 0 0; color: hsl(var(--fg2)); font-size: clamp(0.95rem, 2.4vw, 1.05rem); }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.dh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); gap: 1.25rem; align-items: start; }

.dh-card, .dh-new, .dh-skeleton {
  border-radius: 1.5rem; background: hsl(var(--card)); border: 1px solid hsl(var(--border));
  box-shadow: 0 1px 2px hsl(230 20% 10% / 0.04), 0 8px 24px -12px hsl(230 20% 10% / 0.12);
}
.dh-card {
  display: flex; flex-direction: column; overflow: hidden; text-decoration: none; color: hsl(var(--fg));
  transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.35s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.35s;
  animation: dh-rise 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.dh-card:hover { transform: translateY(-3px); border-color: hsl(var(--p) / 0.35); box-shadow: 0 2px 4px hsl(230 20% 10% / 0.05), 0 22px 40px -18px hsl(230 20% 10% / 0.28); }
.dh-card:focus-visible { outline: 2px solid hsl(var(--p)); outline-offset: 3px; }

.dh-cover { position: relative; aspect-ratio: 16 / 9; overflow: hidden; isolation: isolate; }
.dh-cover-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 30%; transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1); }
.dh-card:hover .dh-cover-img { transform: scale(1.04); }
.dh-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,8,12,0.18) 0%, rgba(10,8,12,0) 35%, rgba(10,8,12,0.62) 100%); }
.dh-cover-text { position: absolute; left: 1.25rem; right: 1.25rem; bottom: 1rem; display: grid; gap: 0.2rem; }
.dh-kind { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.8rem; color: hsl(var(--fg2)); }
.dh-foot { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
.dh-heading {
  margin: 0; font-family: var(--serif); font-weight: 700; font-size: clamp(1.45rem, 4.6vw, 1.85rem);
  line-height: 1.12; letter-spacing: -0.015em; overflow-wrap: anywhere; text-wrap: balance;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.dh-status {
  position: absolute; top: 0.85rem; left: 0.85rem; display: inline-flex; align-items: center; gap: 0.4rem;
  padding: 0.3rem 0.65rem; border-radius: 999px; font-size: 0.74rem; font-weight: 700;
  background: rgba(255,255,255,0.94); color: #3a3a44; box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}
.dh-status-dot { width: 0.45rem; height: 0.45rem; border-radius: 50%; background: #9a9aa6; }
.dh-status[data-published] { color: hsl(145 60% 24%); }
.dh-status[data-published] .dh-status-dot { background: hsl(145 60% 38%); box-shadow: 0 0 0 3px hsl(145 60% 38% / 0.2); }

.dh-body { padding: 1rem 1.25rem 1.15rem; display: grid; gap: 0.85rem; }
.dh-when { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.4rem 0.6rem; font-size: 0.9rem; line-height: 1.35; flex-wrap: wrap; }
.dh-countdown {
  flex-shrink: 0; padding: 0.22rem 0.6rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700;
  color: hsl(var(--p)); background: hsl(var(--p) / 0.1); font-variant-numeric: tabular-nums;
}
.dh-countdown[data-past] { color: hsl(var(--fg2)); background: hsl(var(--fg2) / 0.1); }
.dh-guests { display: grid; gap: 0.5rem; }
.dh-bar { display: flex; gap: 3px; height: 6px; border-radius: 999px; overflow: hidden; }
.dh-bar > span { min-width: 0; border-radius: 999px; }
.dh-open {
  display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.86rem; font-weight: 700; color: hsl(var(--p));
}
.dh-open svg { transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
.dh-card:hover .dh-open svg { transform: translate(2px, -2px); }

.dh-new {
  display: grid; gap: 0.85rem; padding: 1.4rem 1.25rem; border-style: dashed; border-color: hsl(var(--p) / 0.3);
  background: linear-gradient(160deg, hsl(var(--p) / 0.05), hsl(var(--p2) / 0.04)), hsl(var(--card));
  box-shadow: none; animation: dh-rise 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.dh-new-plus { display: grid; place-items: center; width: 2.1rem; height: 2.1rem; border-radius: 0.7rem; color: white; background: linear-gradient(135deg, hsl(var(--p-fill)), hsl(var(--p2))); }
.dh-new-choices { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.dh-choice {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; min-height: 48px; padding: 0 0.75rem;
  border-radius: 1rem; border: 1px solid hsl(var(--border)); background: hsl(var(--card));
  color: hsl(var(--fg)); font-weight: 600; font-size: 0.92rem; text-decoration: none;
  transition: border-color 0.25s, background 0.25s, transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.dh-choice svg { color: hsl(var(--p)); }
.dh-choice:hover { border-color: hsl(var(--p) / 0.45); background: hsl(var(--p) / 0.06); transform: translateY(-1px); }
.dh-choice:focus-visible { outline: 2px solid hsl(var(--p)); outline-offset: 2px; }

.dh-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1rem; }
.dh-seg { display: inline-flex; padding: 3px; border-radius: 999px; background: hsl(var(--card2)); border: 1px solid hsl(var(--border)); }
.dh-seg-btn {
  display: inline-flex; align-items: center; gap: 0.4rem; min-height: 36px; padding: 0 0.9rem; border-radius: 999px;
  font-size: 0.85rem; font-weight: 600; color: hsl(var(--fg2)); cursor: pointer; transition: background 0.2s, color 0.2s, box-shadow 0.2s;
}
.dh-seg-btn[aria-checked="true"] { background: hsl(var(--card)); color: hsl(var(--fg)); box-shadow: 0 1px 3px hsl(230 20% 10% / 0.12); }
.dh-seg-btn:focus-visible { outline: 2px solid hsl(var(--p)); outline-offset: 2px; }
.dh-sort { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: hsl(var(--fg2)); }
.dh-sort select {
  min-height: 36px; padding: 0 2rem 0 0.85rem; border-radius: 999px; border: 1px solid hsl(var(--border));
  background: hsl(var(--card)) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.75rem center;
  appearance: none; color: hsl(var(--fg)); font-weight: 600; font-size: 0.85rem; cursor: pointer;
}

.dh-list {
  list-style: none; margin: 0; padding: 0; border-radius: 1.25rem; overflow: hidden;
  background: hsl(var(--card)); border: 1px solid hsl(var(--border));
  box-shadow: 0 1px 2px hsl(230 20% 10% / 0.04), 0 8px 24px -12px hsl(230 20% 10% / 0.12);
  animation: dh-rise 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.dh-list > li + li { border-top: 1px solid hsl(var(--border)); }
.dh-row { display: flex; align-items: center; gap: 0.9rem; padding: 0.85rem 1rem; text-decoration: none; color: hsl(var(--fg)); transition: background 0.2s; }
.dh-row:hover { background: hsl(var(--p) / 0.04); }
.dh-row:focus-visible { outline: 2px solid hsl(var(--p)); outline-offset: -2px; }
.dh-thumb { position: relative; flex-shrink: 0; width: 3.25rem; height: 3.25rem; border-radius: 0.9rem; overflow: hidden; display: grid; place-items: center; }
.dh-thumb-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.dh-row-main { flex: 1; min-width: 0; display: grid; gap: 0.25rem; }
.dh-row-title { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
.dh-row-heading { font-family: var(--serif); font-weight: 700; font-size: 1.05rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dh-row-status { flex-shrink: 0; font-size: 0.7rem; font-weight: 700; padding: 0.1rem 0.5rem; border-radius: 999px; background: hsl(var(--fg2) / 0.12); color: hsl(var(--fg2)); }
.dh-row-status[data-published] { background: hsl(var(--ok) / 0.14); color: hsl(var(--ok)); }
.dh-row-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 0.2rem 0.6rem; font-size: 0.82rem; color: hsl(var(--fg2)); }
.dh-row-count { font-weight: 700; color: hsl(var(--p)); }
.dh-row-count[data-past] { color: hsl(var(--fg2)); }
.dh-row-chev { flex-shrink: 0; color: hsl(var(--fg2)); transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
.dh-row:hover .dh-row-chev { transform: translateX(2px); }

.dh-skeleton { overflow: hidden; }
.dh-skel-cover { aspect-ratio: 16 / 9; background: hsl(var(--card2)); }
.dh-skel-line { height: 0.8rem; border-radius: 999px; background: hsl(var(--card2)); }
.dh-skeleton > * { animation: dh-pulse 1.4s ease-in-out infinite; }

@keyframes dh-rise { from { opacity: 0; transform: translateY(14px); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes dh-pulse { 50% { opacity: 0.55; } }
@media (prefers-reduced-motion: reduce) {
  .dh-card, .dh-new, .dh-list { animation: none; }
  .dh-skeleton > * { animation: none; }
  .dh-card, .dh-cover-img, .dh-choice, .dh-open svg { transition: none; }
  .dh-card:hover { transform: none; }
  .dh-card:hover .dh-cover-img { transform: none; }
}
@media (max-width: 360px) {
  .dh-new-choices { grid-template-columns: 1fr; }
}
`;
