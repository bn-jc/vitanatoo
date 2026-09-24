import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";
import { PostHogProvider } from "@/components/PostHogProvider";
import { InstanceProvider } from "@/lib/InstanceContext";
import { getInstanceMode, getSalesContact } from "@/lib/instance-mode";
import { getPostHogConfig } from "@/lib/posthog-config";
import { getSiteUrl } from "@/lib/site-url";

// Every page depends on per-deployment runtime env (APP_URL, INSTANCE_MODE,
// POSTHOG_KEY...) — the same built image runs as vitana.rsvp and as every
// <couple>.vitana.rsvp — so nothing may be prerendered with build-time values.
export const dynamic = "force-dynamic";

const TITLE = "Vitana.rsvp — Convite de Casamento Digital";
const DESCRIPTION = "Convite de casamento digital: confirmações RSVP, mapa de mesas e lista de presentes local via M-Pesa, e-Mola e mKesh.";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const indexable = getInstanceMode() === "marketing";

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
      description: "Convite de casamento digital: confirmações RSVP, mapa de mesas e lista de presentes local.",
    },
    alternates: {
      canonical: siteUrl,
    },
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
    <html lang="pt" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <InstanceProvider value={{ mode: getInstanceMode(), sales: getSalesContact() }}>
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
