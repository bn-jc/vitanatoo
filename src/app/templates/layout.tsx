import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Modelos de Convite de Casamento Digital",
  description: "Escolha o modelo do vosso convite de casamento digital: designs inspirados em Moçambique, do clássico ao moderno, todos personalizáveis e adaptados ao telemóvel.",
  alternates: {
    canonical: "/templates",
  },
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
