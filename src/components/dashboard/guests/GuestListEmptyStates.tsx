import type { ReactNode } from "react";
import { Search, UserPlus, Users } from "lucide-react";

/** The guest list, or the messages, before anyone has been added. `tools`: the list's other ways in (Excel). */
export function NoGuestsYet({ onAdd, tools }: { onAdd: () => void; tools?: ReactNode }) {
  return (
    <div style={{
      textAlign: "center",
      padding: "2.5rem 1.25rem",
      background: "hsl(var(--card))",
      border: "1px solid hsl(var(--border))",
      borderRadius: "1.75rem",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
      marginTop: "1rem",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "1.25rem"
    }}>
      <div style={{
        width: "4.5rem",
        height: "4.5rem",
        borderRadius: "50%",
        background: "hsl(var(--p)/0.1)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "hsl(var(--p))"
      }}>
        <Users size={32} />
      </div>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.40rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
        Quem vem à festa?
      </h3>
      <p style={{ color: "hsl(var(--fg2))", maxWidth: "480px", margin: 0, fontSize: "0.9rem", lineHeight: 1.6 }}>
        Comece por um convidado, só com o nome e o telemóvel. Cada um recebe o seu link pessoal.
      </p>
      <button type="button" className="btn btn-primary" style={{ color: "white", padding: "0.75rem 2rem", marginTop: "0.5rem", maxWidth: "100%", whiteSpace: "normal" }} onClick={onAdd}>
        <UserPlus size={18} /> Adicionar o primeiro convidado
      </button>
      {tools && <div className="no-guests-tools">{tools}</div>}
    </div>
  );
}

/** The search and filters match nobody on the list. */
export function NoGuestMatches({ searchTerm, onClear }: { searchTerm: string; onClear: () => void }) {
  return (
    <div style={{ textAlign: "center", padding: "3rem 1.5rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", marginTop: "1rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.85rem" }}>
      <Search size={28} style={{ color: "hsl(var(--fg2)/0.6)" }} />
      <p style={{ margin: 0, fontWeight: 700 }}>Nenhum convidado encontrado</p>
      <p style={{ margin: 0, fontSize: "0.88rem", color: "hsl(var(--fg2))" }}>
        {searchTerm.trim() ? `Nenhum convidado corresponde a "${searchTerm.trim()}"` : "Nenhum convidado corresponde"} com os filtros escolhidos.
      </p>
      <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} onClick={onClear}>
        Limpar pesquisa e filtros
      </button>
    </div>
  );
}
