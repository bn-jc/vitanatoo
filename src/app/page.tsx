import type { Metadata } from "next";
import MarketingLanding from "@/components/marketing/MarketingLanding";
import PersonalLinkPage from "@/components/instance/PersonalLinkPage";
import { buildSalesContactUrl, getInstanceMode, getSalesContact } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // A couple's root page is generic on purpose (see PersonalLinkPage) — the
  // default title/OG from the root layout, never anything invitation-specific.
  if (getInstanceMode() === "couple") return { title: { absolute: "Vitana.rsvp" } };
  return {};
}

/**
 * `/` depends on the deployment (src/lib/instance-mode.ts): the brand
 * site's landing page on vitana.rsvp, or the minimal "use your personal
 * link" page on a couple's instance.
 */
export default function Home() {
  if (getInstanceMode() === "couple") return <PersonalLinkPage />;

  const contactUrl = buildSalesContactUrl(getSalesContact(), "Olá! Gostaria de saber mais sobre o Vitana.rsvp para o nosso casamento.");
  return <MarketingLanding siteUrl={getSiteUrl()} contactUrl={contactUrl} />;
}
