"use client";
import React, { useState, useEffect } from 'react';
import { Clock, Table as TableIcon } from "lucide-react";
import { getTables, type Guest, type Table } from "@/lib/invitations";
import SectionTitle from "./SectionTitle";

interface SeatingChartProps {
  invitationId: string;
  colors: any;
  fonts: any;
  revealDate?: string;
  guest?: Guest | null;
  title?: string;
}

export default function SeatingChart({ invitationId, colors, fonts, revealDate, guest, title = "Mapa de Mesas" }: SeatingChartProps) {
  const [tables, setTables] = useState<Table[]>([]);

  useEffect(() => {
    async function load() {
      const data = await getTables(invitationId);
      setTables(data);
    }
    load();
  }, [invitationId]);

  const isRevealed = !revealDate || new Date() >= new Date(revealDate);

  if (!isRevealed) {
    return (
      <section style={{ width: "100%", maxWidth: 600 }}>
        {title && title.trim() !== "" && (
          <SectionTitle title={title} colors={colors} fonts={fonts} />
        )}
        <div style={{ padding: "3rem 2.5rem", borderRadius: "2.5rem", textAlign: "center", background: colors.card, border: `1px solid ${colors.primary}15`, display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5rem" }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: `${colors.primary}10`, color: colors.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Clock size={40} />
          </div>
          <div>
            <h3 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.5rem", marginBottom: "0.5rem" }}>Em breve!</h3>
            <p style={{ color: colors.muted }}>O mapa de mesas será revelado no dia <br/> <strong>{new Date(revealDate!).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.</p>
          </div>
        </div>
      </section>
    );
  }

  // If no guest is provided or guest is not identified, we do not show the seating chart section
  if (!guest) {
    return null;
  }

  const table = tables.find(t => t.id === guest.tableId);

  // If guest is valid but has no table assigned yet
  if (!table) {
    return (
      <section style={{ width: "100%", maxWidth: 600 }}>
        {title && title.trim() !== "" && (
          <SectionTitle title={title} colors={colors} fonts={fonts} />
        )}
        <div style={{ padding: "2.5rem", borderRadius: "2.5rem", textAlign: "center", background: colors.card, border: `1px solid ${colors.primary}15` }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: `${colors.primary}10`, color: colors.primary, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
            <TableIcon size={36} />
          </div>
          <h3 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.5rem", marginBottom: "0.5rem" }}>Organizando Lugares</h3>
          <p style={{ color: colors.muted }}>Olá {guest.name}, o seu lugar está a ser preparado pelos noivos. Por favor, volte a verificar mais tarde!</p>
        </div>
      </section>
    );
  }

  return (
    <section style={{ width: "100%", maxWidth: 600 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={colors} fonts={fonts} />
      )}
      <div style={{ padding: "2.5rem", borderRadius: "2.5rem", textAlign: "center", background: colors.card, border: `2px solid ${colors.primary}40`, boxShadow: `0 20px 50px ${colors.primary}20` }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: colors.primary, color: "white", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem", boxShadow: `0 10px 30px ${colors.primary}40` }}>
          <TableIcon size={36} />
        </div>
        <h3 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.8rem", marginBottom: "1rem" }}>Lugar Reservado!</h3>
        <p style={{ color: colors.muted, fontSize: "1.1rem", marginBottom: "1.5rem" }}>Olá {guest.name}, temos um lugar especial para si na:</p>
        <div style={{ 
          fontSize: "3rem", fontWeight: 900, color: colors.primary, 
          background: `${colors.primary}10`, padding: "1.5rem", borderRadius: "1.5rem",
          letterSpacing: "-0.02em"
        }}>
          {table.name}
        </div>
      </div>
    </section>
  );
}
