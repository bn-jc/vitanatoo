import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";
import { PostHogProvider } from "@/components/PostHogProvider";
import { InstanceProvider } from "@/lib/InstanceContext";
import { onlinePaymentsOn } from "@/lib/zenofy";
import { storageBaseFromEnv } from "@/lib/photo-variants";
import { getInstanceMode, getSalesContact, isBrandSite } from "@/lib/instance-mode";
import { getPostHogConfig } from "@/lib/posthog-config";
import { getSiteUrl } from "@/lib/site-url";

// Every page depends on per-deployment runtime env (APP_URL, INSTANCE_MODE,
// POSTHOG_KEY...) — the same built image runs as vitana.rsvp and as every
// <couple>.vitana.rsvp — so nothing may be prerendered with build-time values.
export const dynamic = "force-dynamic";

const TITLE = "Vitana.rsvp — Convites digitais de casamento e aniversário em Moçambique";
const DESCRIPTION = "Convites digitais de casamento e de aniversário em Moçambique: link pessoal para cada convidado por WhatsApp, confirmação de presença (RSVP), mapa de mesas e presentes via M-Pesa, e-Mola e mKesh.";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const indexable = isBrandSite(getInstanceMode());

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: TITLE,
      template: "%s | Vitana.rsvp",
    },
    description: DESCRIPTION,
    authors: [{ name: "Vitana.rsvp" }],
    creator: "Vitana.rsvp",
    publisher: "Vitana.rsvp",
    // A couple's wedding instance is never indexed — only the brand site is.
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "pt_MZ",
      url: siteUrl,
      title: TITLE,
      description: DESCRIPTION,
      siteName: "Vitana.rsvp",
    },
    twitter: {
      card: "summary_large_image",
      title: TITLE,
      description: DESCRIPTION,
    },
    // No site-wide canonical: one set here is inherited by any page that
    // doesn't set its own, marking it a duplicate of the home page. Each
    // indexable page (home, /demos, /templates, /terms, /demo) sets its own.
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-MZ" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <InstanceProvider value={{ mode: getInstanceMode(), sales: getSalesContact(), photoBase: storageBaseFromEnv(), onlinePayments: onlinePaymentsOn() }}>
          <PostHogProvider config={getPostHogConfig()}>
            <ToastProvider>
              {children}
            </ToastProvider>
          </PostHogProvider>
        </InstanceProvider>
      </body>
    </html>
  );
}
