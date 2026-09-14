"use client";
import { Search } from "lucide-react";
import type { BroadcastFilter } from "@/lib/guests/messageTemplates";

interface QueueEmptyStateProps {
  searchTerm: string;
  broadcastFilter: BroadcastFilter;
}

export default function QueueEmptyState({ searchTerm, broadcastFilter }: QueueEmptyStateProps) {
  return (
    <div
      className="glass"
      style={{
        padding: "3.5rem 2rem",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1rem",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {searchTerm ? (
        <>
          <div
            style={{
              width: "4rem",
              height: "4rem",
              borderRadius: "50%",
              background: "hsl(var(--fg2)/0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "hsl(var(--fg2))",
            }}
          >
            <Search size={28} />
          </div>
          <h3
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.5rem",
              fontWeight: 700,
            }}
          >
            Sem resultados
          </h3>
          <p
            style={{
              color: "hsl(var(--fg2))",
              maxWidth: "420px",
              fontSize: "0.88rem",
              lineHeight: 1.6,
              margin: "0 auto",
            }}
          >
            Nenhum convidado encontrado na fila com "{searchTerm}".
          </p>
        </>
      ) : (
        <div
          style={{
            position: "relative",
            width: "100%",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {/* Floating confetti particles */}
          {Array.from({ length: 16 }).map((_, i) => {
            const delay = (i * 0.15).toFixed(2);
            const left = (5 + i * 6.2).toFixed(1);
            const size = 6 + (i % 3) * 4;
            const colors = ["#FFD700", "#FF6B6B", "#25D366", "#4FC3F7", "#A78BFA", "#F472B6"];
            const color = colors[i % colors.length];
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  bottom: -20,
                  left: `${left}%`,
                  width: size,
                  height: size,
                  borderRadius: i % 2 === 0 ? "50%" : "2px",
                  background: color,
                  animation: `bubbleUp 3.2s infinite ease-out`,
                  animationDelay: `${delay}s`,
                  opacity: 0,
                  pointerEvents: "none",
                }}
              />
            );
          })}

          <div
            style={{
              fontSize: "4rem",
              lineHeight: 1,
              animation: "pulse 2.5s infinite ease-in-out",
              marginBottom: "0.75rem",
            }}
          >
            🎉
          </div>
          <h3
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.7rem",
              fontWeight: 800,
            }}
          >
            Fila Concluída!
          </h3>
          <p
            style={{
              color: "hsl(var(--fg2)/0.85)",
              maxWidth: "440px",
              fontSize: "0.92rem",
              lineHeight: 1.65,
              margin: "0.5rem auto 1.5rem",
            }}
          >
            {broadcastFilter === "NOT_SENT" &&
              "Todos os convidados pendentes receberam o convite inicial. Excelente trabalho! 💌"}
            {broadcastFilter === "NUDGE" &&
              "Todos os convidados pendentes foram lembrados. Aguarde pelas confirmações! 🕊️"}
            {broadcastFilter === "CONFIRMED" &&
              "Sem convidados confirmados adicionais para contactar neste momento! 🥂"}
            {broadcastFilter === "ALL" &&
              "Todos os convidados da lista foram processados com sucesso!"}
          </p>
        </div>
      )}
    </div>
  );
}
