import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://vitana.rsvp"),
  title: {
    default: "Vitana.rsvp — Convite de Casamento Digital",
    template: "%s | Vitana.rsvp",
  },
  description: "Convite de casamento digital, self-hosted: confirmações RSVP, mapa de mesas e lista de presentes local via M-Pesa, e-Mola e mKesh.",
  authors: [{ name: "Vitana.rsvp" }],
  creator: "Vitana.rsvp",
  publisher: "Vitana.rsvp",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "pt_MZ",
    url: "https://vitana.rsvp",
    title: "Vitana.rsvp — Convite de Casamento Digital",
    description: "Convite de casamento digital, self-hosted: confirmações RSVP, mapa de mesas e lista de presentes local via M-Pesa, e-Mola e mKesh.",
    siteName: "Vitana.rsvp",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vitana.rsvp — Convite de Casamento Digital",
    description: "Convite de casamento digital, self-hosted: confirmações RSVP, mapa de mesas e lista de presentes local.",
  },
  alternates: {
    canonical: "https://vitana.rsvp",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

import { ToastProvider } from "@/components/ui/Toast";
import { PostHogProvider } from "@/components/PostHogProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <PostHogProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
