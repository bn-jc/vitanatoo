import { redirect } from "next/navigation";

/** Its settings now live with the part of the invitation they belong to (Settings > Secções). */
export default async function MovedSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/${id}/settings/sections#registry`);
}
