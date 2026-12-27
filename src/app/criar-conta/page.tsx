import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";
import { getSession } from "@/lib/session";
import { safeNextPath } from "@/lib/safe-next-path";
import SignupCard from "./SignupCard";

export const metadata: Metadata = { title: "Criar conta" };

/** Signing up: only on the shared app (INSTANCE_MODE=platform). `?next=` is
 * where to go on to (e.g. the demo they chose), straight away when already logged in. */
export default async function CriarContaPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  if (getInstanceMode() !== "platform") notFound();
  const { next: raw } = await searchParams;
  const next = typeof raw === "string" ? safeNextPath(raw, "") || null : null;
  if (await getSession()) redirect(next ?? "/dashboard");
  return <SignupCard next={next} siteHost={getSiteUrl().replace(/^https?:\/\//, "").replace(/\/+$/, "")} />;
}
