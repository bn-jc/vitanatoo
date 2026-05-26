import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Vitana.rsvp - Convites de Casamento Digitais Premium",
    template: "%s | Vitana.rsvp",
  },
  description: "Crie convites de casamento digitais interativos e modernos. Confirmações RSVP em tempo real, mapas de mesas e lista de presentes local integrada com M-Pesa, e-Mola e mKesh.",
  keywords: [
    "convite de casamento",
    "convite digital Moçambique",
    "RSVP digital",
    "lista de casamento M-Pesa",
    "mapa de mesas interativo",
    "Vitana RSVP",
    "noivos Moçambique"
  ],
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
    title: "Vitana.rsvp - Convites de Casamento Digitais Premium",
    description: "Crie convites de casamento digitais interativos e modernos. Confirmações RSVP em tempo real, mapas de mesas e lista de presentes local integrada com M-Pesa, e-Mola e mKesh.",
    siteName: "Vitana.rsvp",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vitana.rsvp - Convites de Casamento Digitais Premium",
    description: "Crie convites de casamento digitais interativos e modernos. Confirmações RSVP em tempo real, mapas de mesas e lista de presentes local integrada.",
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
import { GDPRNotice } from "@/components/ui/GDPRNotice";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ToastProvider>
          {children}
          <GDPRNotice />
        </ToastProvider>
      </body>
    </html>
  );
}
