import type { Metadata } from "next";
import PlansSection from "@/components/admin/PlansSection";
import { AdminFrame, requireAdminPage } from "../admin-page";

export const metadata: Metadata = { title: "Planos", robots: { index: false, follow: false } };

/** The price plans, in our admin on the shared app. */
export default async function AdminPlansPage() {
  await requireAdminPage("/admin/planos");
  return <AdminFrame><PlansSection /></AdminFrame>;
}
