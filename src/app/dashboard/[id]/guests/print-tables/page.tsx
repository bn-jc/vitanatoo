"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { getInvitation, getTables, type Invitation, type Table } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";
import { getTemplate } from "@/lib/templates";

interface CardStyle {
  primary: string;
  secondary: string;
  text: string;
  muted: string;
  heading: string;
}

/** The invitation's own palette and heading font, for printing on white
 * paper: a dark template keeps its accents but gets dark text. */
function cardStyle(inv: Invitation): CardStyle {
  const tmpl = getTemplate(inv.templateId || "onyx");
  const c = { ...tmpl.colors, ...Object.fromEntries(Object.entries(inv.customColors ?? {}).filter(([, v]) => v)) };
  const darkPaper = tmpl.category === "Dark" && !inv.customColors?.bg;
  return {
    primary: c.primary,
    secondary: c.secondary,
    text: darkPaper ? "#1C1A17" : c.text,
    muted: darkPaper ? "#6B6259" : c.muted,
    heading: tmpl.fonts.heading,
  };
}

/** Smaller type for longer names, so they still fit on two or three lines. */
function nameSize(name: string): string {
  if (name.length > 40) return "5.5cqw";
  if (name.length > 26) return "7cqw";
  if (name.length > 14) return "8.5cqw";
  return "10.5cqw";
}

function formatCardDate(date?: string): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

/** Line — diamond — line, the divider under the table's name. */
function Divider({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 120 12" style={{ width: "34cqw", height: "auto", display: "block" }} aria-hidden="true">
      <line x1="0" y1="6" x2="48" y2="6" stroke={color} strokeWidth="0.6" />
      <circle cx="51" cy="6" r="1" fill={color} />
      <path d="M60 1 65 6 60 11 55 6Z" fill="none" stroke={color} strokeWidth="0.8" />
      <path d="M60 3.5 62.5 6 60 8.5 57.5 6Z" fill={color} />
      <circle cx="69" cy="6" r="1" fill={color} />
      <line x1="72" y1="6" x2="120" y2="6" stroke={color} strokeWidth="0.6" />
    </svg>
  );
}

/** A small diamond sitting on each corner of the frame. */
function Corner({ color, style }: { color: string; style: React.CSSProperties }) {
  return (
    <div aria-hidden="true" style={{
      position: "absolute", width: "2.4cqw", height: "2.4cqw", background: "#fff",
      border: `0.3cqw solid ${color}`, transform: "translate(-50%, -50%) rotate(45deg)", ...style,
    }} />
  );
}

/** One half of a folded table card. */
function CardFace({ table, inv, s, flipped }: { table: Table; inv: Invitation; s: CardStyle; flipped?: boolean }) {
  const date = formatCardDate(inv.eventDate);
  const modernHeading = s.heading === "Outfit";
  return (
    <div style={{
      position: "relative", flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
      transform: flipped ? "rotate(180deg)" : undefined,
    }}>
      {/* Double frame */}
      <div aria-hidden="true" style={{ position: "absolute", inset: "5cqw", border: `0.35cqw solid ${s.primary}` }} />
      <div aria-hidden="true" style={{ position: "absolute", inset: "6.4cqw", border: `0.15cqw solid ${s.secondary}` }} />
      <Corner color={s.primary} style={{ left: "5cqw", top: "5cqw" }} />
      <Corner color={s.primary} style={{ left: "calc(100% - 5cqw)", top: "5cqw" }} />
      <Corner color={s.primary} style={{ left: "5cqw", top: "calc(100% - 5cqw)" }} />
      <Corner color={s.primary} style={{ left: "calc(100% - 5cqw)", top: "calc(100% - 5cqw)" }} />

      <div style={{
        position: "relative", display: "flex", flexDirection: "column", alignItems: "center",
        gap: "2.2cqw", padding: "0 12cqw", textAlign: "center",
      }}>
        <div style={{
          fontFamily: `'${s.heading}', serif`, fontSize: nameSize(table.name), color: s.text, lineHeight: 1.15,
          fontWeight: modernHeading ? 300 : 500,
          textTransform: modernHeading ? "uppercase" : undefined,
          letterSpacing: modernHeading ? "0.08em" : "0.01em",
          overflowWrap: "anywhere", textWrap: "balance",
        }}>
          {table.name}
        </div>
        <Divider color={s.primary} />
        <div style={{ fontFamily: "'Great Vibes', cursive", fontSize: "6.4cqw", color: s.primary, lineHeight: 1.2 }}>
          {inv.brideName} & {inv.groomName}
        </div>
        {date && (
          <div style={{ fontSize: "1.7cqw", color: s.muted, textTransform: "uppercase", letterSpacing: "0.3em" }}>
            {date}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PrintTableCardsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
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
      setTables(await getTables(id as string));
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

  const s = cardStyle(inv);

  return (
    <div style={{ minHeight: "100vh", background: "#EFEDEA", color: "#111", fontFamily: "var(--font, sans-serif)" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        .table-card { container-type: inline-size; aspect-ratio: 210 / 297; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @media print {
          .no-print { display: none !important; }
          @page { size: A4 portrait; margin: 0; }
          .table-cards-wrap { padding: 0 !important; gap: 0 !important; background: #fff; }
          .table-card { width: 210mm !important; height: 297mm !important; max-width: none !important; aspect-ratio: auto; box-shadow: none !important; break-after: page; }
          .table-card:last-child { break-after: auto; }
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
          disabled={tables.length === 0}
          style={{
            display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.25rem",
            borderRadius: "999px", border: "none", background: "#111", color: "#fff",
            fontWeight: 700, fontSize: "0.9rem", cursor: tables.length === 0 ? "not-allowed" : "pointer",
            opacity: tables.length === 0 ? 0.5 : 1,
          }}
        >
          <Printer size={16} /> Imprimir
        </button>
      </div>

      <p className="no-print" style={{ maxWidth: 560, margin: "1.5rem auto 0", padding: "0 1.5rem", color: "#555", fontSize: "0.9rem", textAlign: "center" }}>
        Uma folha A4 por mesa, nas cores do seu convite. Dobre ao meio pela linha tracejada para a folha ficar em pé em cima da mesa, com o nome visível dos dois lados.
      </p>

      {tables.length === 0 ? (
        <p style={{ color: "#555", padding: "2rem 1.5rem", textAlign: "center" }}>
          Ainda não há mesas. Crie-as no separador Mesas dos convidados.
        </p>
      ) : (
        <div className="table-cards-wrap" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5rem", padding: "1.5rem 1rem" }}>
          {tables.map((t) => (
            <div
              key={t.id}
              className="table-card"
              style={{
                width: "100%", maxWidth: 480, background: "#fff", display: "flex", flexDirection: "column",
                boxShadow: "0 6px 24px rgba(0,0,0,0.08)",
              }}
            >
              {/* Upside down, so it reads the right way round from the other side once folded. */}
              <CardFace table={t} inv={inv} s={s} flipped />
              <div aria-hidden="true" style={{ borderTop: "1px dashed #ccc" }} />
              <CardFace table={t} inv={inv} s={s} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
