"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { getInvitation, getGuests, getTables, type Invitation, type Guest, type Table } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";
import { formatDate } from "@/lib/date-utils";

export default function PrintGuestListPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) { router.push("/login"); return; }
      if (!id) return;

      const data = await getInvitation(id as string);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      setInv(data);
      const [guestsData, tablesData] = await Promise.all([getGuests(id as string), getTables(id as string)]);
      setGuests(guestsData);
      setTables(tablesData);
      setLoading(false);
    }
    load();
  }, [id, router]);

  if (loading || !inv) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}>
        <Loader2 className="spin" size={32} style={{ color: "#111" }} />
      </div>
    );
  }

  const tableNameById = new Map(tables.map((t) => [t.id, t.name]));
  const sortedGuests = [...guests].sort((a, b) => a.name.localeCompare(b.name, "pt-PT"));

  return (
    <div style={{ minHeight: "100vh", background: "#fff", color: "#111", fontFamily: "var(--font, sans-serif)" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          .no-print { display: none !important; }
          @page { margin: 1.5cm; }
          thead { display: table-header-group; }
          tr { break-inside: avoid; }
        }
      `}} />

      <div className="no-print" style={{
        position: "sticky", top: 0, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "1rem 1.5rem", borderBottom: "1px solid #ddd", background: "#fff", zIndex: 10,
      }}>
        <button
          type="button"
          onClick={() => router.back()}
          style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "none", border: "none", color: "#111", cursor: "pointer", fontSize: "0.9rem" }}
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.25rem",
            borderRadius: "999px", border: "none", background: "#111", color: "#fff",
            fontWeight: 700, fontSize: "0.9rem", cursor: "pointer",
          }}
        >
          <Printer size={16} /> Imprimir
        </button>
      </div>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>
          {inv.brideName} & {inv.groomName}
        </h1>
        <p style={{ margin: "0.25rem 0 0", color: "#555", fontSize: "0.95rem" }}>
          {formatDate(inv.eventDate)}{inv.location ? ` — ${inv.location}` : ""}
        </p>
        <p style={{ margin: "0.25rem 0 1.5rem", color: "#555", fontSize: "0.85rem" }}>
          Lista de Convidados ({sortedGuests.length}) — ordenada por nome
        </p>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #111" }}>
              <th style={{ textAlign: "left", padding: "0.6rem 0.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.03em" }}>Nome</th>
              <th style={{ textAlign: "left", padding: "0.6rem 0.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.03em" }}>Nº Pessoas</th>
              <th style={{ textAlign: "left", padding: "0.6rem 0.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.03em" }}>Mesa</th>
            </tr>
          </thead>
          <tbody>
            {sortedGuests.map((g) => (
              <tr key={g.id} style={{ borderBottom: "1px solid #ddd" }}>
                <td style={{ padding: "0.6rem 0.5rem", fontSize: "0.95rem" }}>{g.name}</td>
                <td style={{ padding: "0.6rem 0.5rem", fontSize: "0.95rem" }}>{g.count}</td>
                <td style={{ padding: "0.6rem 0.5rem", fontSize: "0.95rem" }}>{(g.tableId && tableNameById.get(g.tableId)) || "Sem Mesa"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {sortedGuests.length === 0 && (
          <p style={{ color: "#555", padding: "2rem 0", textAlign: "center" }}>Ainda não há convidados para listar.</p>
        )}
      </div>
    </div>
  );
}
