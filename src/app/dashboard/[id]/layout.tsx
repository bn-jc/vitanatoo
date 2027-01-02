import type { Metadata } from "next";

// A plain title here would drop the brand from the pages below (Convidados, Mural, Editar).
export const metadata: Metadata = { title: { default: "Início do convite", template: "%s | Vitana.rsvp" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
