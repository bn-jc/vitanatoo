import { notFound, redirect } from "next/navigation";
import DashboardMarker from "@/components/dashboard/DashboardMarker";
import { isAdminAccount } from "@/lib/admin-auth";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSession } from "@/lib/session";

/** Lets only admin accounts (ADMIN_PHONES, src/lib/admin-auth.ts) on to one of our admin pages, on the shared app; `path` is where logging in returns to. */
export async function requireAdminPage(path: string) {
  if (getInstanceMode() !== "platform") notFound();
  if (!(await getSession())) redirect(`/login?next=${path}`);
  // Logged in, but not an admin: the page doesn't exist for them.
  if (!(await isAdminAccount())) notFound();
}

export function AdminFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-page" style={{ position: "relative", alignItems: "flex-start", justifyContent: "flex-start" }}>
      <DashboardMarker />
      <div className="mesh-bg" />
      <main style={{ width: "100%", maxWidth: 960, margin: "0 auto", padding: "2rem 0 4rem", position: "relative", zIndex: 1, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1.5rem" }}>
        {children}
      </main>
    </div>
  );
}
