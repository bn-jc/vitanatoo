import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { safeNextPath } from "@/lib/safe-next-path";
import LoginPage from "./LoginPage";

export const metadata: Metadata = { title: "Entrar" };

/** Logging in. Whoever already is goes straight on, to `?next=` or their dashboard. */
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  if (await getSession()) redirect(safeNextPath(typeof next === "string" ? next : null));
  return <LoginPage />;
}
