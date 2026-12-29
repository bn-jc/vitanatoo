/** Shown above the guest list while the invitation is still a draft. */
export default function UnpublishedNotice({ onPublish }: { onPublish: () => void }) {
  return (
    <div className="glass" style={{
      background: "linear-gradient(135deg, hsl(var(--p)/0.03), hsl(var(--p)/0.07))",
      border: "1px solid hsl(var(--p)/0.2)",
      borderRadius: "1.25rem",
      padding: "1.25rem",
      marginBottom: "1.5rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1.25rem",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
      flexWrap: "wrap"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1, minWidth: "min(280px, 100%)" }}>
        <span style={{ fontSize: "1.3rem" }}>⚠️</span>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
          <h5 style={{ margin: 0, fontWeight: 700, fontSize: "0.9rem", color: "hsl(var(--fg))" }}>
            Convite por publicar
          </h5>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
            O convite ainda é um rascunho: os convidados só o conseguem abrir depois de o publicar.
          </p>
        </div>
      </div>
      <button type="button" className="btn btn-primary" style={{ color: "white", fontSize: "0.85rem" }} onClick={onPublish}>
        Publicar agora
      </button>
    </div>
  );
}
