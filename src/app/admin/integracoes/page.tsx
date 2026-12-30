import type { Metadata } from "next";
import IntegrationsStatusSection from "@/components/admin/IntegrationsStatusSection";
import { AdminFrame, requireAdminPage } from "../admin-page";

export const metadata: Metadata = { title: "Integrações", robots: { index: false, follow: false } };

/** Whether WhatsApp, storage and email work, in our admin on the shared app: customers never see it. */
export default async function AdminIntegrationsPage() {
  await requireAdminPage("/admin/integracoes");
  return <AdminFrame><IntegrationsStatusSection /></AdminFrame>;
}
