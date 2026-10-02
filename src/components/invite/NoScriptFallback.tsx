import type { Invitation } from "@/lib/invitations";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { formatDate } from "@/lib/date-utils";

interface NoScriptFallbackProps {
  invitation: Invitation;
}

/**
 * The rest of the invite (splash, RSVP, everything) only renders once React
 * hydrates — there's no non-JS path through it. This gives a guest without
 * JavaScript enough to not hit a dead end: who/when/where, plus how to
 * still confirm presence.
 */
export default function NoScriptFallback({ invitation }: NoScriptFallbackProps) {
  const coupleNames = formatCoupleFirstNames(invitation);

  return (
    <noscript>
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem 1.5rem",
          background: "#0A0A0A",
          color: "#F5F0E8",
          fontFamily: "Georgia, serif",
          textAlign: "center",
          boxSizing: "border-box",
        }}
      >
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 700, color: "#E0A96D", marginBottom: "0.75rem" }}>
            {coupleNames}
          </h1>
          {invitation.eventDate && (
            <p style={{ fontSize: "1.05rem", margin: "0 0 0.35rem" }}>{formatDate(invitation.eventDate)}</p>
          )}
          {invitation.location && (
            <p style={{ fontSize: "1.05rem", margin: "0 0 1.5rem", opacity: 0.85 }}>{invitation.location}</p>
          )}
          <p style={{ fontSize: "0.95rem", lineHeight: 1.6, opacity: 0.9, margin: "0 0 0.75rem" }}>
            Este convite precisa de JavaScript ativado para mostrar todos os detalhes e permitir confirmar a sua presença.
          </p>
          <p style={{ fontSize: "0.95rem", lineHeight: 1.6, opacity: 0.9 }}>
            Ative o JavaScript no seu navegador e recarregue a página, ou responda diretamente à mensagem em que recebeu este link para confirmar a sua presença.
          </p>

          {invitation.showProgram && invitation.programItems?.length ? (
            <div style={{ marginTop: "2.5rem", textAlign: "left" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#E0A96D", marginBottom: "1.25rem", textAlign: "center" }}>
                {invitation.programTitle && invitation.programTitle.trim() !== "" ? invitation.programTitle : "Programa"}
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                {invitation.programItems.map((item) => (
                  <div key={item.id}>
                    {item.location && (
                      <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#E0A96D", fontWeight: 700, marginBottom: "0.2rem" }}>
                        {item.location}
                      </div>
                    )}
                    <div style={{ fontSize: "1.05rem", fontWeight: 600 }}>{item.title}</div>
                    <div style={{ fontSize: "0.9rem", opacity: 0.85 }}>{item.time}</div>
                    {(item.map || item.location) && (
                      <a
                        href={item.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: "0.85rem", color: "#E0A96D" }}
                      >
                        Ver no Mapa
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </noscript>
  );
}
