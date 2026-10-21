"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { getInvitation, getGuests, getTables, getGuestGroups, type Invitation, type Guest, type Table, type GuestGroup } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";
import { formatDate } from "@/lib/date-utils";
import { groupGuestsByGroup, matchesGroupFilter, UNGROUPED_FILTER, UNGROUPED_LABEL } from "@/lib/guests/groups";
import { formatCoupleNames } from "@/lib/couple-names";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";
import { doorEntries, doorParty, doorTotals, nameInitial, type DoorEntry } from "@/lib/guests/door-list";
import { printPalette, type PrintPalette } from "@/lib/print-palette";

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function countsLabel(guests: Guest[]) {
  const t = doorTotals(guests);
  return `${plural(t.invites, "convite", "convites")} · ${plural(t.people, "pessoa", "pessoas")}`;
}

/** Who the door list leaves out, said on screen so it's no surprise. */
function leftOutNote(pending: number, declined: number) {
  const parts = [
    pending > 0 && plural(pending, "convite por confirmar", "convites por confirmar"),
    declined > 0 && plural(declined, "convite que não vem", "convites que não vêm"),
  ].filter(Boolean);
  return `Só aparece quem confirmou presença: ficam de fora ${parts.join(" e ")}.`;
}

/** Line — diamond — line, under the couple's names and at the end of the list. */
function Ornament({ color, width = 150 }: { color: string; width?: number }) {
  return (
    <svg viewBox="0 0 120 12" style={{ width, maxWidth: "70%", height: "auto", display: "block", margin: "0 auto" }} aria-hidden="true">
      <line x1="0" y1="6" x2="48" y2="6" stroke={color} strokeWidth="0.6" />
      <circle cx="51" cy="6" r="1" fill={color} />
      <path d="M60 1 65 6 60 11 55 6Z" fill="none" stroke={color} strokeWidth="0.8" />
      <path d="M60 3.5 62.5 6 60 8.5 57.5 6Z" fill={color} />
      <circle cx="69" cy="6" r="1" fill={color} />
      <line x1="72" y1="6" x2="120" y2="6" stroke={color} strokeWidth="0.6" />
    </svg>
  );
}

/** An empty box to tick on paper as each person arrives. */
function CheckBox({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <span aria-hidden="true" className={size < 16 ? "door-box door-box-sm" : "door-box"} style={{
      display: "inline-block", flex: "none", width: size, height: size, borderRadius: 3,
      border: `1.5px solid ${color}`, background: "#fff",
    }} />
  );
}

function Stat({ value, label, s }: { value: number; label: string; s: PrintPalette }) {
  return (
    <div style={{ flex: "1 1 5.5rem", minWidth: 0, padding: "0.35rem 0.25rem", textAlign: "center" }}>
      <div style={{ fontFamily: `'${s.heading}', 'Playfair Display', serif`, fontSize: "1.6rem", lineHeight: 1.1, color: s.text }}>{value}</div>
      <div className="door-stat-label" style={{ fontSize: "0.62rem", letterSpacing: "0.12em", textTransform: "uppercase", color: s.muted, marginTop: "0.2rem", overflowWrap: "break-word" }}>{label}</div>
    </div>
  );
}

/** "Convite criado com Vitana.rsvp", at the foot of the list and of every printed page. */
function VitanaCredit({ s }: { s: PrintPalette }) {
  return (
    <span style={{ fontSize: "0.62rem", letterSpacing: "0.16em", textTransform: "uppercase", color: s.muted }}>
      Lista criada com <span style={{ color: s.primary, fontWeight: 800, letterSpacing: "0.08em" }}>Vitana.rsvp</span>
    </span>
  );
}

/** One confirmed guest and everyone coming with them, each with a box to tick. */
function DoorGuest({ g, s, tableName, groupName }: { g: Guest; s: PrintPalette; tableName: string | null; groupName: string | null }) {
  const party = doorParty(g);
  return (
    <tr className="door-guest" data-testid="door-guest">
      <td className="door-check"><CheckBox color={s.primary} /></td>
      <td className="door-name">
        <span style={{
          fontFamily: `'${s.heading}', 'Playfair Display', serif`, fontSize: "1.05em", color: s.text,
        }}>{g.name}</span>
        {/* Everyone by name, for checking people in at the door. */}
        {(party.named.length > 0 || party.unnamed > 0) && (
          <div data-testid="print-companions" className="door-companions">
            {party.named.map((name, i) => (
              <span key={i} className="door-companion" style={{ color: s.text }}>
                <CheckBox color={s.primary} size={14} />
                {/* Near the guest's own size, so a companion is easy to spot. */}
                <span style={{ fontSize: "0.97em", overflowWrap: "anywhere" }}>{name}</span>
              </span>
            ))}
            {party.unnamed > 0 && (
              <span className="door-companion" style={{ fontStyle: "italic", color: s.muted, fontSize: "0.85em" }}>
                <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.25rem", flex: "none" }}>
                  {Array.from({ length: party.unnamed }, (_, i) => <CheckBox key={i} color={s.primary} size={14} />)}
                </span>
                <span>
                  {party.named.length > 0 ? "e mais " : "+ "}
                  {plural(party.unnamed, "acompanhante", "acompanhantes")} sem nome
                </span>
              </span>
            )}
          </div>
        )}
      </td>
      <td className="door-cell door-people" data-label="Pessoas" style={{ color: s.text }}>
        {isComingWithFewer(g) ? `${peopleComing(g)} de ${g.count}` : party.people}
      </td>
      <td className="door-cell" data-label="Mesa" style={{ color: tableName ? s.text : s.muted }}>{tableName ?? "Sem mesa"}</td>
      {groupName !== null && <td className="door-cell" data-label="Grupo" style={{ color: s.muted }}>{groupName}</td>}
    </tr>
  );
}

/** A section's guests as one table, filed under the letter their name starts with,
 * with each named companion also filed under theirs. */
function DoorList({ guests, s, tableNameById, groupNameById, showGroup }: {
  guests: Guest[]; s: PrintPalette; tableNameById: Map<string, string>; groupNameById: Map<string, string>; showGroup: boolean;
}) {
  const byLetter: { letter: string; entries: DoorEntry<Guest>[] }[] = [];
  for (const entry of doorEntries(guests)) {
    const letter = nameInitial(entry.name);
    const last = byLetter[byLetter.length - 1];
    if (last && last.letter === letter) last.entries.push(entry);
    else byLetter.push({ letter, entries: [entry] });
  }
  const columns = showGroup ? 5 : 4;
  const th = (label: string, className = "") => (
    <th className={className} style={{ color: s.muted, borderBottom: `1.5px solid ${s.primary}` }}>{label}</th>
  );
  return (
    <table className="door-table" style={{ "--door-accent": s.primary } as React.CSSProperties}>
      <colgroup>
        <col style={{ width: "2.4rem" }} />
        <col />
        <col style={{ width: "4.2rem" }} />
        <col style={{ width: "9rem" }} />
        {showGroup && <col style={{ width: "9rem" }} />}
      </colgroup>
      <thead>
        <tr>
          {th("✓", "door-check")}
          {th("Convidado")}
          {th("Pessoas", "door-people")}
          {th("Mesa")}
          {showGroup && th("Grupo")}
        </tr>
      </thead>
      {byLetter.map(({ letter, entries }) => {
        // Pointers that follow one another go two to a line: half the rows.
        const lines: DoorEntry<Guest>[][] = [];
        for (const e of entries) {
          const last = lines[lines.length - 1];
          if (e.kind === "pointer" && last && last.length === 1 && last[0].kind === "pointer") last.push(e);
          else lines.push([e]);
        }
        const row = (line: DoorEntry<Guest>[], i: number) => line[0].kind === "pointer" ? (
            <tr key={`p-${line[0].guest.id}-${i}`} className="door-pointer">
              <td className="door-check" />
              <td colSpan={columns - 1}>
                <div className="door-pointer-pair">
                  {line.map((p) => (
                    <span key={`${p.guest.id}-${p.name}`} data-testid="door-pointer" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                      <span style={{ fontSize: "0.97em", color: s.text }}>{p.name}</span>
                      <span style={{ fontSize: "0.85em", fontStyle: "italic", color: s.muted, marginLeft: "0.5rem" }}>
                        → vem com {p.guest.name}
                      </span>
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ) : (
            <DoorGuest
              key={line[0].guest.id}
              g={line[0].guest}
              s={s}
              tableName={(line[0].guest.tableId && tableNameById.get(line[0].guest.tableId)) || null}
              groupName={showGroup ? (line[0].guest.groupId && groupNameById.get(line[0].guest.groupId)) || UNGROUPED_LABEL : null}
            />
          );
        // The letter shares a body with its first name, which printing
        // keeps together, so a letter is never left alone at a page's foot.
        return (
          <React.Fragment key={letter}>
            <tbody className="door-keep">
              <tr className="door-letter">
                <td colSpan={columns}>
                  <span style={{ fontFamily: `'${s.heading}', 'Playfair Display', serif`, color: s.primary }}>{letter}</span>
                </td>
              </tr>
              {row(lines[0], 0)}
            </tbody>
            {lines.length > 1 && <tbody>{lines.slice(1).map((line, i) => row(line, i + 1))}</tbody>}
          </React.Fragment>
        );
      })}
      <tfoot className="door-print-only">
        <tr><td colSpan={columns} style={{ textAlign: "center", paddingTop: "0.6rem" }}><VitanaCredit s={s} /></td></tr>
      </tfoot>
    </table>
  );
}

/**
 * The door list. `?groups=<id>,<id>` limits it to those guest groups
 * (UNGROUPED_FILTER for guests with no group) and `?split=1` prints one
 * section per group, each starting on a new page. Both are kept in the URL
 * so a particular list can be bookmarked or reopened.
 */
export default function PrintGuestListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [groups, setGroups] = useState<GuestGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedKeys = (searchParams.get("groups") ?? "").split(",").filter(Boolean);
  const split = searchParams.get("split") === "1";

  const updateUrl = (keys: string[], nextSplit: boolean) => {
    const params = new URLSearchParams();
    if (keys.length > 0) params.set("groups", keys.join(","));
    if (nextSplit) params.set("split", "1");
    const qs = params.toString();
    router.replace(`/dashboard/${id}/guests/print${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  const toggleKey = (key: string) => {
    updateUrl(selectedKeys.includes(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key], split);
  };

  useEffect(() => {
    async function load() {
      if (!id) return;
      // In parallel, not one after another (see the overview page).
      const [user, data, guestsData, tablesData, groupsData] = await Promise.all([
        getCurrentUser(), getInvitation(id as string),
        getGuests(id as string), getTables(id as string), getGuestGroups(id as string),
      ]);
      if (!user) { router.push("/login"); return; }
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      setInv(data);
      setGuests(guestsData);
      setTables(tablesData);
      setGroups(groupsData);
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
  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  // A group deleted since the link was made just drops out of the selection.
  const activeKeys = selectedKeys.filter((k) => k === UNGROUPED_FILTER || groupNameById.has(k));
  // Only those who confirmed are expected at the door.
  const confirmed = guests.filter((g) => g.status === "CONFIRMED");
  const hasUngrouped = confirmed.some((g) => !g.groupId || !groupNameById.has(g.groupId));
  const selectableKeys = [...groups.map((g) => ({ key: g.id, name: g.name })), ...(hasUngrouped ? [{ key: UNGROUPED_FILTER, name: UNGROUPED_LABEL }] : [])];

  const inGroups = guests
    .map((g) => (g.groupId && !groupNameById.has(g.groupId) ? { ...g, groupId: null } : g))
    .filter((g) => activeKeys.length === 0 || activeKeys.some((k) => matchesGroupFilter(g, k)));
  const sortedGuests = inGroups
    .filter((g) => g.status === "CONFIRMED")
    .sort((a, b) => a.name.localeCompare(b.name, "pt-PT"));

  const sections = split
    ? groupGuestsByGroup(sortedGuests, groups)
    : [{ key: "all", name: "", guests: sortedGuests }];
  const listLabel = activeKeys.length === 0
    ? ""
    : ` — ${activeKeys.map((k) => (k === UNGROUPED_FILTER ? UNGROUPED_LABEL : groupNameById.get(k))).join(", ")}`;
  // The group column is only worth its space when the one list mixes groups.
  const showGroupColumn = !split && groups.length > 0 && activeKeys.length !== 1;

  const s = printPalette(inv);
  // Of everyone in the chosen groups, so the screen can say who's left out.
  const totals = doorTotals(inGroups);
  const place = [formatDate(inv.eventDate), inv.location].filter(Boolean).join(" · ");

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: "0.35rem 0.8rem", borderRadius: "999px", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer",
    border: `1px solid ${active ? "#111" : "#ccc"}`, background: active ? "#111" : "#fff", color: active ? "#fff" : "#111",
    maxWidth: "100%", overflowWrap: "anywhere", textAlign: "left",
  });

  return (
    <div className="door-root" style={{ minHeight: "100vh", background: "#F4F1EC", color: s.text, fontFamily: "'Outfit', var(--font, sans-serif)" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        .door-sheet { background: #fff; box-shadow: 0 10px 40px rgba(0,0,0,0.08); border-radius: 6px; }
        .door-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 0.9rem; }
        .door-table th { text-align: left; font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; padding: 0.55rem 0.5rem; }
        .door-table td { padding: 0.55rem 0.5rem; vertical-align: top; overflow-wrap: anywhere; border-bottom: 1px solid color-mix(in srgb, var(--door-accent) 16%, transparent); }
        .door-table .door-check { text-align: center; }
        .door-table .door-people { text-align: center; font-weight: 600; }
        .door-table td.door-check { padding-top: 0.7rem; }
        .door-guest:nth-child(odd) td { background: color-mix(in srgb, var(--door-accent) 4%, transparent); }
        .door-letter td { padding: 0.75rem 0.5rem 0.15rem; font-size: 1.15rem; line-height: 1; border-bottom: 1px solid color-mix(in srgb, var(--door-accent) 45%, transparent); }
        .door-companions { display: flex; flex-direction: column; gap: 0.3rem; margin-top: 0.4rem; }
        .door-companion { display: inline-flex; align-items: center; gap: 0.4rem; min-width: 0; }
        .door-pointer td { padding-top: 0.4rem; padding-bottom: 0.4rem; }
        .door-pointer-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.3rem 1.5rem; }
        .door-print-only { display: none; }
        @media (max-width: 360px) { .door-stat-label { letter-spacing: 0.03em !important; } }
        @media screen and (max-width: 560px) {
          .door-table, .door-table tbody, .door-table tr, .door-table td { display: block; width: 100%; }
          .door-table thead, .door-table colgroup { display: none; }
          .door-guest { position: relative; padding: 0.6rem 0 0.6rem 2.2rem; border-bottom: 1px solid color-mix(in srgb, var(--door-accent) 16%, transparent); }
          .door-guest td { border: none; padding: 0; background: none !important; }
          .door-pointer { padding: 0.45rem 0 0.45rem 2.2rem; border-bottom: 1px solid color-mix(in srgb, var(--door-accent) 16%, transparent); }
          .door-pointer td { border: none; padding: 0 !important; }
          .door-pointer td.door-check { display: none; }
          .door-pointer-pair { grid-template-columns: 1fr; }
          .door-table td.door-check { position: absolute; left: 0.35rem; top: 0.75rem; width: auto; padding: 0; }
          .door-guest .door-cell { display: inline-block; width: auto; margin: 0.45rem 0.9rem 0 0; font-size: 0.8rem; text-align: left; padding: 0 !important; }
          .door-guest .door-cell::before { content: attr(data-label) " "; font-size: 0.58rem; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.7; font-weight: 500; }
        }
        @media print {
          .no-print { display: none !important; }
          @page {
            margin: 1.1cm 1.2cm 1.3cm;
            @bottom-right { content: "Página " counter(page) " de " counter(pages); font: 7pt 'Outfit', sans-serif; letter-spacing: 0.08em; color: #8a8378; }
          }
          html, body { background: #fff !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .door-root, .door-page { background: #fff !important; min-height: 0 !important; padding: 0 !important; }
          .door-sheet { box-shadow: none; border-radius: 0; padding: 0 !important; margin: 0 !important; max-width: none !important; }
          .door-guest, .door-pointer, .door-keep { break-inside: avoid; }
          .door-letter, .door-section-title { break-after: avoid; }
          .door-print-only { display: table-footer-group; }
          .door-screen-only { display: none !important; }
          /* Dense, so even a few hundred guests fit on few sheets: one line
             per guest, companions on the same line as their name. */
          .door-table { font-size: 0.7rem; }
          .door-table td, .door-table th { padding-top: 0.12rem; padding-bottom: 0.12rem; line-height: 1.3; }
          .door-table th { padding-top: 0.25rem; padding-bottom: 0.25rem; }
          .door-table td.door-check { padding-top: 0.16rem; }
          .door-table .door-letter td { padding: 0.3rem 0.5rem 0.02rem; font-size: 0.85rem; }
          .door-pointer td { padding-top: 0.08rem; padding-bottom: 0.08rem; }
          .door-companions { display: inline-flex; flex-direction: row; flex-wrap: wrap; gap: 0.1rem 0.8rem; margin: 0 0 0 0.8rem; vertical-align: baseline; }
          .door-box { width: 11px !important; height: 11px !important; border-width: 1.2px !important; vertical-align: middle; }
          .door-box-sm { width: 9px !important; height: 9px !important; }
          .door-stats { display: none !important; }
          .door-header { margin-bottom: 0.6rem !important; }
          .door-header h1 { font-size: 2rem !important; margin: 0.15rem 0 0.25rem !important; }
          .door-header p { margin-top: 0.35rem !important; }
          .print-section + .print-section { break-before: page; }
        }
      `}} />

      <div className="no-print" style={{
        position: "sticky", top: 0, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "1rem 1.5rem", borderBottom: "1px solid #e4dfd6", background: "#fff", zIndex: 10,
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

      {groups.length > 0 && (
        <div className="no-print" style={{ maxWidth: 820, margin: "0 auto", padding: "1.25rem 1.5rem 0", color: "#111" }}>
          <div style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.5rem" }}>Que grupos imprimir?</div>
          <div role="group" aria-label="Grupos a imprimir" style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <button type="button" aria-pressed={activeKeys.length === 0} style={chipStyle(activeKeys.length === 0)} onClick={() => updateUrl([], split)}>
              Todos
            </button>
            {selectableKeys.map(({ key, name }) => (
              <button key={key} type="button" aria-pressed={activeKeys.includes(key)} style={chipStyle(activeKeys.includes(key))} onClick={() => toggleKey(key)}>
                {name}
              </button>
            ))}
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.85rem", fontSize: "0.9rem", cursor: "pointer" }}>
            <input type="checkbox" checked={split} onChange={(e) => updateUrl(activeKeys, e.target.checked)} />
            Separar por grupo (cada grupo numa página)
          </label>
        </div>
      )}

      <div className="door-page" style={{ padding: "1.5rem 0.75rem 3rem" }}>
        <div className="door-sheet" style={{ maxWidth: 820, margin: "0 auto", padding: "2.75rem clamp(1rem, 5vw, 3rem)" }}>
          <header className="door-header" style={{ textAlign: "center", marginBottom: "1.75rem" }}>
            <div style={{ fontSize: "0.68rem", letterSpacing: "0.32em", textTransform: "uppercase", color: s.muted, overflowWrap: "anywhere" }}>
              Convidados confirmados{listLabel}
            </div>
            <h1 style={{
              fontFamily: "'Great Vibes', cursive", fontWeight: 400, fontSize: "clamp(2.2rem, 9vw, 3.4rem)",
              lineHeight: 1.15, color: s.primary, margin: "0.4rem 0 0.5rem", overflowWrap: "anywhere",
            }}>
              {formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}
            </h1>
            <Ornament color={s.primary} />
            {place && (
              <p style={{ margin: "0.75rem 0 0", fontSize: "0.72rem", letterSpacing: "0.2em", textTransform: "uppercase", color: s.muted, overflowWrap: "anywhere" }}>
                {place}
              </p>
            )}
          </header>

          {sortedGuests.length > 0 && (
            <div className="door-stats" style={{
              display: "flex", flexWrap: "wrap", justifyContent: "center", margin: "0 auto 1.25rem", maxWidth: 560,
              borderTop: `1px solid ${s.primary}55`, borderBottom: `1px solid ${s.primary}55`, padding: "0.6rem 0",
            }}>
              <Stat value={totals.confirmed} label={totals.confirmed === 1 ? "Convite confirmado" : "Convites confirmados"} s={s} />
              <Stat value={doorTotals(sortedGuests).people} label="Pessoas a receber" s={s} />
            </div>
          )}
          {(totals.pending > 0 || totals.declined > 0) && (
            <p className="door-screen-only" style={{ textAlign: "center", fontSize: "0.82rem", color: s.muted, margin: "0 auto 1.25rem", maxWidth: 520 }}>
              {leftOutNote(totals.pending, totals.declined)}
            </p>
          )}

          {sections.map((section) => (
            <section key={section.key} className="print-section">
              {split && (
                <h2 className="door-section-title" style={{
                  fontFamily: `'${s.heading}', 'Playfair Display', serif`, fontWeight: 500, fontSize: "1.35rem", color: s.text,
                  margin: "2rem 0 0.25rem", display: "flex", justifyContent: "space-between", alignItems: "baseline",
                  flexWrap: "wrap", gap: "0.25rem 1rem", overflowWrap: "anywhere",
                }}>
                  <span>{section.name}</span>
                  <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.72rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 500, color: s.muted }}>
                    {countsLabel(section.guests)}
                  </span>
                </h2>
              )}
              <DoorList guests={section.guests} s={s} tableNameById={tableNameById} groupNameById={groupNameById} showGroup={showGroupColumn} />
            </section>
          ))}

          {sortedGuests.length === 0 ? (
            <p style={{ color: s.muted, padding: "2rem 0", textAlign: "center" }}>
              {guests.length === 0
                ? "Ainda não há convidados para listar."
                : confirmed.length === 0
                  ? "Ainda ninguém confirmou presença."
                  : "Nenhum convidado confirmado nos grupos escolhidos."}
            </p>
          ) : (
            <footer className="door-screen-only" style={{ marginTop: "2.25rem", textAlign: "center" }}>
              <Ornament color={s.primary} width={110} />
              <p style={{ margin: "0.6rem 0 0.9rem", fontSize: "0.72rem", letterSpacing: "0.14em", textTransform: "uppercase", color: s.muted }}>
                Assinale cada pessoa à chegada · ordenada por nome
              </p>
              <VitanaCredit s={s} />
            </footer>
          )}
        </div>
      </div>
    </div>
  );
}
