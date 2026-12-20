import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getInstanceMode } from "@/lib/instance-mode";
import { isAdminAccount } from "@/lib/admin-auth";
import { getSession } from "@/lib/session";
import { getSiteUrl } from "@/lib/site-url";
import DashboardMarker from "@/components/dashboard/DashboardMarker";
import AdminConsole from "@/components/admin/AdminConsole";

export const metadata: Metadata = { title: "Administração", robots: { index: false, follow: false } };

/** Our admin on the shared app: the customers, and creating one. For admin accounts only (ADMIN_PHONES, src/lib/admin-auth.ts). */
export default async function AdminPage() {
  if (getInstanceMode() !== "platform") notFound();
  if (!(await getSession())) redirect("/login?next=/admin");
  // Logged in, but not an admin: the page doesn't exist for them.
  if (!(await isAdminAccount())) notFound();
  const siteUrl = getSiteUrl().replace(/\/+$/, "");
  const siteHost = siteUrl.replace(/^https?:\/\//, "");
  return (
    <div className="auth-page" style={{ position: "relative", alignItems: "flex-start" }}>
      <DashboardMarker />
      <div className="mesh-bg" />
      <AdminConsole siteHost={siteHost} siteUrl={siteUrl} />
    </div>
  );
}
