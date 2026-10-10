"use client";
import { Search } from "lucide-react";
import type { MessageFilter } from "@/lib/guests/messageTemplates";

interface MessageListEmptyStateProps {
  searchTerm: string;
  filter: MessageFilter;
}

const COPY: Record<MessageFilter, string> = {
  NOT_SENT: "Todos os convidados pendentes já receberam o convite inicial. Excelente trabalho! 💌",
  NUDGE: "Todos os convidados pendentes já foram lembrados. Aguarde pelas confirmações! 🕊️",
  OPENED: "Nenhum convidado pendente abriu o convite ainda. Assim que abrirem, aparecem aqui. 👀",
  CONFIRMED: "Sem convidados confirmados para contactar neste momento.",
  FAILED: "Sem envios falhados de momento — tudo em ordem! ✅",
  ALL: "Ainda não há convidados nesta lista.",
};

export default function MessageListEmptyState({ searchTerm, filter }: MessageListEmptyStateProps) {
  return (
    <div
      className="glass"
      style={{ padding: "3.5rem 2rem", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}
    >
      <div
        style={{
          width: "4rem",
          height: "4rem",
          borderRadius: "50%",
          background: searchTerm ? "hsl(var(--fg2)/0.1)" : "hsl(145 60% 50%/0.1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: searchTerm ? "hsl(var(--fg2))" : "hsl(145 60% 45%)",
          fontSize: "1.75rem",
        }}
      >
        {searchTerm ? <Search size={28} /> : "✅"}
      </div>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, margin: 0 }}>
        {searchTerm ? "Sem resultados" : "Tudo em dia"}
      </h3>
      <p style={{ color: "hsl(var(--fg2))", maxWidth: "440px", fontSize: "0.88rem", lineHeight: 1.6, margin: "0 auto" }}>
        {searchTerm ? `Nenhum convidado encontrado com "${searchTerm}".` : COPY[filter]}
      </p>
    </div>
  );
}
