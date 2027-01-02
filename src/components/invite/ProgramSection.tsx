"use client";
import React from "react";
import { Clock, Gem, Church, Wine, Camera, Music, Utensils, Heart, type LucideIcon } from "lucide-react";
import SectionTitle from "./SectionTitle";
import DressCode from "./DressCode";
import MagazineProgramme from "./magazine/MagazineProgramme";
import ThreadProgramme from "./thread/ThreadProgramme";
import CakeProgramme from "./candles/CakeProgramme";
import ScenesProgramme from "./panels/ScenesProgramme";
import TrailProgramme from "./trail/TrailProgramme";
import ClothProgramme from "./cloth/ClothProgramme";
import TracklistProgramme from "./vinyl/TracklistProgramme";
import WardrobeProgramme from "./toybox/WardrobeProgramme";
import MatchProgramme from "./pitch/MatchProgramme";
import { useInviteLayout } from "./InviteLayoutContext";
import { type Invitation, type InviteColors, type InviteFonts, type ProgramItem } from "@/lib/invitations";
import { renderFormattedText } from "@/lib/richText";
import { momentMapUrl } from "@/lib/first-moment";

interface ProgramSectionProps {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  renderScrollButton: (id: string) => React.ReactNode;
}

export default function ProgramSection({ inv, c, f, renderScrollButton }: ProgramSectionProps) {
  const layout = useInviteLayout();
  const magazine = layout === "magazine";
  const dressCode = inv.dressCode?.trim();
  const programNote = inv.programNote?.trim();
  if (!inv.showProgram || !inv.programItems?.length) {
    // The dress code still shows with the programme off, on its own.
    if (!dressCode) return null;
    return (
      <section aria-label="Dress code" style={{ width: "100%", maxWidth: 800, padding: "3rem 1.5rem", boxSizing: "border-box" }}>
        <DressCode value={dressCode} c={c} f={f} />
      </section>
    );
  }

  const alignment = inv.programAlignment || "center";
  const alignItems =
    alignment === "left" ? "flex-start" : alignment === "right" ? "flex-end" : "center";
  const justifyContent =
    alignment === "left" ? "flex-start" : alignment === "right" ? "flex-end" : "center";

  return (
    <section
      id="program"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        maxWidth: magazine ? 1000 : 800,
        padding: magazine ? "clamp(4rem, 14vw, 7rem) var(--mag-gutter) 0" : "3rem 1.5rem",
        boxSizing: "border-box",
      }}
    >
      {inv.programTitle && inv.programTitle.trim() !== "" && (
        <SectionTitle title={inv.programTitle} colors={c} fonts={f} />
      )}
      {inv.programStyle === "timeline" ? (
        <ProgramTimeline items={inv.programItems} c={c} f={f} />
      ) : magazine ? (
        <MagazineProgramme items={inv.programItems} dressCode={dressCode} c={c} f={f} />
      ) : layout === "thread" ? (
        <ThreadProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "candles" ? (
        <CakeProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "panels" ? (
        <ScenesProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "trail" ? (
        <TrailProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "cloth" ? (
        <ClothProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "vinyl" ? (
        <TracklistProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "toybox" ? (
        <WardrobeProgramme items={inv.programItems} c={c} f={f} />
      ) : layout === "pitch" ? (
        <MatchProgramme items={inv.programItems} c={c} f={f} />
      ) : (
      <div style={{ display: "flex", flexDirection: "column", gap: "3rem", textAlign: alignment, alignItems, width: "100%" }}>
        {inv.programItems?.map((item) => (
          <div key={item.id} style={{ display: "flex", flexDirection: "column", alignItems, gap: "0.25rem" }}>
            {item.location && (
              <div style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.1em", color: c.primary, fontWeight: 700, marginBottom: "0.2rem" }}>
                {item.location}
              </div>
            )}
            <h3 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.6rem", fontWeight: 600, color: c.text, margin: 0, lineHeight: 1.2 }}>
              {item.title}
            </h3>
            {item.directions?.trim() && (
              <div style={{ fontSize: "0.9rem", fontStyle: "italic", color: c.muted }}>({item.directions.trim()})</div>
            )}
            <div style={{ fontSize: "0.95rem", fontWeight: 500, color: c.muted, marginBottom: "0.75rem", display: "flex", alignItems: "center", justifyContent, gap: "0.4rem", marginTop: "0.2rem" }}>
              <Clock size={14} style={{ opacity: 0.8 }} />
              <span>{item.time}</span>
            </div>
            {(item.map || item.location) && (
              <a
                href={momentMapUrl(item) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="invite-map-btn"
                style={{
                  "--map-btn-primary": c.primary,
                } as React.CSSProperties}
              >
                <span>Ver no Mapa</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            )}
          </div>
        ))}
      </div>
      )}
      {programNote && (
        <p id="program-note" style={{ margin: magazine ? "1.5rem 0 0" : "2.5rem auto 0", maxWidth: magazine ? "none" : 460, width: magazine ? "100%" : undefined, textAlign: magazine ? "left" : "center", fontStyle: "italic", fontSize: "1rem", lineHeight: 1.6, color: c.muted, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{renderFormattedText(programNote, "story", c)}</p>
      )}
      {dressCode && !(magazine && inv.programStyle !== "timeline") && (
        <div style={{ marginTop: "3rem", width: "100%" }}>
          <DressCode value={dressCode} c={c} f={f} />
        </div>
      )}
      {renderScrollButton("program")}
    </section>
  );
}

/** An icon for a moment of the day, guessed from its title. */
function iconFor(title: string): LucideIcon {
  const t = title.toLocaleLowerCase("pt-PT");
  if (/civil|registo|conservat|anéis|aneis|alianç/.test(t)) return Gem;
  if (/relig|igreja|missa|capela|bênção|bencao|culto|templo/.test(t)) return Church;
  if (/copo|água|agua|recep|festa|brinde|cocktail/.test(t)) return Wine;
  if (/jantar|almoço|almoco|banquete|refei/.test(t)) return Utensils;
  if (/foto|sessão|sessao/.test(t)) return Camera;
  if (/dança|danca|música|musica|baile|dj/.test(t)) return Music;
  return Heart;
}

/** The day as a timeline (Invitation.programStyle "timeline"): an icon per moment on a line, time, place and how to get there. */
function ProgramTimeline({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  return (
    <ol data-testid="program-timeline" style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", maxWidth: 460, display: "flex", flexDirection: "column", textAlign: "left" }}>
      {items.map((item, i) => {
        const Icon = iconFor(item.title || "");
        const last = i === items.length - 1;
        const href = momentMapUrl(item);
        return (
          <li key={item.id} style={{ display: "flex", gap: "1rem" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 44, flexShrink: 0 }}>
              <span style={{ width: 44, height: 44, borderRadius: "50%", background: last ? c.primary : `${c.primary}18`, color: last ? c.onFill ?? "#ffffff" : c.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={20} aria-hidden="true" />
              </span>
              {!last && <span style={{ flex: 1, width: 2, minHeight: 24, background: `${c.primary}30` }} />}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem", paddingBottom: last ? 0 : "1.75rem", minWidth: 0 }}>
              {item.time && <span style={{ fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.12em", color: c.primary }}>{item.time}</span>}
              <h3 style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.25, color: c.text, overflowWrap: "anywhere" }}>{item.title}</h3>
              {item.location && <span style={{ fontSize: "0.92rem", color: c.text, opacity: 0.85, overflowWrap: "anywhere" }}>{item.location}</span>}
              {item.directions?.trim() && (
                <span style={{ alignSelf: "flex-start", marginTop: "0.3rem", fontSize: "0.82rem", lineHeight: 1.4, color: c.text, background: `${c.primary}10`, borderRadius: "0.6rem", padding: "0.35rem 0.6rem", overflowWrap: "anywhere" }}>
                  <strong style={{ fontWeight: 700 }}>Como chegar:</strong> {item.directions.trim()}
                </span>
              )}
              {href && (
                <a className="programme-map-link" href={href} target="_blank" rel="noopener noreferrer" style={{ alignSelf: "flex-start", minHeight: 36, display: "inline-flex", alignItems: "center", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.1em", color: c.primary, textTransform: "uppercase" }}>
                  Ver no mapa
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
