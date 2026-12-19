import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getInstanceMode } from "@/lib/instance-mode";
import { ADMIN_COOKIE, isAdminAccount, isAdminSession } from "@/lib/admin-auth";
import { getSiteUrl } from "@/lib/site-url";
import DashboardMarker from "@/components/dashboard/DashboardMarker";
import AdminSignIn from "@/components/admin/AdminSignIn";
import AdminConsole from "@/components/admin/AdminConsole";

export const metadata: Metadata = { title: "Administração", robots: { index: false, follow: false } };

/** Our admin on the shared app: the customers, and creating one. Signed in with ADMIN_SECRET (src/lib/admin-auth.ts). */
export default async function AdminPage() {
  if (getInstanceMode() !== "platform") notFound();
  // An admin account (ADMIN_PHONES, logged in normally) or the temporary ADMIN_SECRET session.
  const signedIn = (await isAdminAccount()) || (await isAdminSession((await cookies()).get(ADMIN_COOKIE)?.value));
  const siteUrl = getSiteUrl().replace(/\/+$/, "");
  const siteHost = siteUrl.replace(/^https?:\/\//, "");
  return (
    <div className="auth-page" style={{ position: "relative", alignItems: signedIn ? "flex-start" : undefined }}>
      <DashboardMarker />
      <div className="mesh-bg" />
      {signedIn ? <AdminConsole siteHost={siteHost} siteUrl={siteUrl} /> : <AdminSignIn />}
    </div>
  );
}
