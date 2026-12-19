import type { Metadata } from "next";
import MarketingLanding from "@/components/marketing/MarketingLanding";
import PersonalLinkPage from "@/components/instance/PersonalLinkPage";
import { buildSalesContactUrl, getInstanceMode, getLandingContactMessage, getSalesContact } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // A couple's root page is generic on purpose (see PersonalLinkPage) — the
  // default title/OG from the root layout, never anything invitation-specific.
  if (getInstanceMode() === "couple") return { title: { absolute: "Vitana.rsvp" } };
  return { alternates: { canonical: "/" } };
}

/**
 * `/` depends on the deployment (src/lib/instance-mode.ts): the brand
 * site's landing page on vitana.rsvp, or the minimal "use your personal
 * link" page on a couple's instance.
 */
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (getInstanceMode() === "couple") return <PersonalLinkPage />;

  const { utm_source } = await searchParams;
  const source = typeof utm_source === "string" ? utm_source : null;
  const contactUrl = buildSalesContactUrl(getSalesContact(), getLandingContactMessage(source));
  // No "Criar convite"/"Entrar" yet, even on the shared app: signup and login
  // work at /criar-conta and /login by direct address until everything is set
  // up (MarketingLanding's selfService is ready to turn on).
  return <MarketingLanding siteUrl={getSiteUrl()} contactUrl={contactUrl} />;
}
