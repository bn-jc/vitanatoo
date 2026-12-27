import type { Metadata } from "next";
import AdminConsole from "@/components/admin/AdminConsole";
import { getSiteUrl } from "@/lib/site-url";
import { AdminFrame, requireAdminPage } from "./admin-page";

export const metadata: Metadata = { title: "Administração", robots: { index: false, follow: false } };

/** Our admin on the shared app: the customers, and creating one. */
export default async function AdminPage() {
  await requireAdminPage("/admin");
  const siteUrl = getSiteUrl().replace(/\/+$/, "");
  const siteHost = siteUrl.replace(/^https?:\/\//, "");
  return <AdminFrame><AdminConsole siteHost={siteHost} siteUrl={siteUrl} /></AdminFrame>;
}
