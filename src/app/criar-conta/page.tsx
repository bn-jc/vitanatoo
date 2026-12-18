import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";
import { getSession } from "@/lib/session";
import SignupCard from "./SignupCard";

export const metadata: Metadata = { title: "Criar conta" };

/** Signing up: only on the shared app (INSTANCE_MODE=platform). Already logged in, on to the dashboard. */
export default async function CriarContaPage() {
  if (getInstanceMode() !== "platform") notFound();
  if (await getSession()) redirect("/dashboard");
  return <SignupCard siteHost={getSiteUrl().replace(/^https?:\/\//, "").replace(/\/+$/, "")} />;
}
