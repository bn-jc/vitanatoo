import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Templates de Convite",
  description: "Explore os templates de convite de casamento digital disponíveis no Vitana.rsvp.",
  alternates: {
    canonical: "https://vitana.rsvp/templates",
  },
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
