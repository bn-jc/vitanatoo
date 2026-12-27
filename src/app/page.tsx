import type { Metadata } from "next";
import MarketingLanding from "@/components/marketing/MarketingLanding";
import PersonalLinkPage from "@/components/instance/PersonalLinkPage";
import { buildSalesContactUrl, getInstanceMode, getLandingContactMessage, getSalesContact, salesWhatsAppNumber } from "@/lib/instance-mode";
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
  const sales = getSalesContact();
  const message = getLandingContactMessage(source);
  const contactUrl = buildSalesContactUrl(sales, message);
  // "Criar convite", "Entrar" and the prices only on the shared app, which has the
  // accounts; the brand-only site has no database behind them.
  const platform = getInstanceMode() === "platform";
  // The prices come from the database, which only the shared app has: a
  // dynamic import, so the brand-only site never loads @/lib/db.
  const plans = platform ? await (await import("@/lib/public-plans")).getPublicPlans() : [];
  return <MarketingLanding siteUrl={getSiteUrl()} contactUrl={contactUrl} whatsapp={salesWhatsAppNumber(sales, message)} sales={sales} selfService={platform} plans={plans} />;
}
