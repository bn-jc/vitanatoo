import type { CSSProperties } from "react";
import { ImageResponse } from "next/og";
import type { SealInviteData } from "@/lib/invite-image-seal";
import { CARD_SIZE, headingFamily, loadCardFonts } from "@/lib/rsvp-card-render";
import { layoutSeats, seatsCaption } from "@/lib/seat-map";

/**
 * Draws the image invite's "seal" style (src/lib/invite-image-seal.ts) as a 1080×1350 PNG, the
 * same portrait size as the confirmation card: a dark arched panel with the
 * couple's initials pressed into a wax seal inside a crescent of leaves and
 * their names; beside it the guest's name on a paper tag, the date as three
 * tiles, the programme, their table, the couple's note and where to confirm.
 *
 * next/og (satori) only understands flexbox and a subset of CSS: every
 * element with more than one child needs `display: flex`.
 */

export async function renderSealInvite(data: SealInviteData): Promise<Buffer> {
  const fonts = await loadCardFonts();
  const response = new ImageResponse(<SealInvite data={data} />, { ...CARD_SIZE, fonts });
  return Buffer.from(await response.arrayBuffer());
}

// ── Layout ────────────────────────────────────────────────────────────────

const flex: CSSProperties = { display: "flex" };
const column: CSSProperties = { display: "flex", flexDirection: "column" };
const SANS = "Outfit";
const SERIF = "Playfair Display";
const SCRIPT = "Alex Brush";

/** True for a dark "#rrggbb"/"#rgb" colour (anything else counts as light). */
export function isDarkColor(color: string): boolean {
  const hex = color.trim().match(/^#([0-9a-f]{6}|[0-9a-f]{3})$/i)?.[1];
  if (!hex) return false;
  const full = hex.length === 3 ? hex.split("").map((ch) => ch + ch).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
}

function SealInvite({ data }: { data: SealInviteData }) {
  const c = data.colors;
  const darkPage = isDarkColor(c.bg);
  // The arched panel: the page's ink on a light invitation, its card colour
  // on a dark one — always the darker of the two, with the page colour as ink.
  const panel = darkPage ? c.card : c.text;
  const panelInk = darkPage ? c.text : c.bg;
  const heading = headingFamily(data.headingFont);
  const { width, height } = CARD_SIZE;

  return (
    <div style={{ ...flex, width, height, background: c.bg, padding: 48, gap: 40, fontFamily: SANS, color: c.text }}>
      {/* Left: the arched panel */}
      <div style={{ ...column, alignItems: "center", width: 400, height: height - 96, borderRadius: "200px 200px 28px 28px", background: panel, color: panelInk, padding: "56px 30px 44px", border: `2px solid ${c.primary}55` }}>
        <div style={{ ...column, alignItems: "center", justifyContent: "center", flex: 1 }}>
          <Seal initials={data.initials} wax={c.primary} />
          <div style={{ ...column, alignItems: "center", textAlign: "center", marginTop: 22, fontSize: 19, fontWeight: 600, letterSpacing: 6, color: panelInk, opacity: 0.85 }}>
            {data.eventLabel.split(" · ").map((line) => <div key={line} style={flex}>{line}</div>)}
          </div>
          <div style={{ ...column, alignItems: "center", marginTop: 6, fontFamily: SCRIPT, fontSize: 84, lineHeight: 1.05, textAlign: "center" }}>
            <div style={flex}>{data.names[0]}</div>
            {data.names[1] && <div style={{ ...flex, fontSize: 50, color: c.primary }}>&amp;</div>}
            {data.names[1] && <div style={flex}>{data.names[1]}</div>}
          </div>
        </div>
        {data.verse && (
          <div style={{ ...column, alignItems: "center", paddingTop: 24, borderTop: `1.5px solid ${panelInk}40`, gap: 8, textAlign: "center" }}>
            <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 25, lineHeight: 1.4 }}>“{data.verse.text}”</div>
            {data.verse.ref && <div style={{ ...flex, fontSize: 17, fontWeight: 600, letterSpacing: 3, opacity: 0.85 }}>{data.verse.ref.toUpperCase()}</div>}
          </div>
        )}
      </div>

      {/* Right: for whom, when, where */}
      <div style={{ ...column, flex: 1, gap: 30, paddingTop: 16 }}>
        <div style={{ ...column, alignSelf: "flex-start", maxWidth: 540, transform: "rotate(-3deg)", background: `${c.primary}24`, borderRadius: "8px 8px 18px 18px", padding: "20px 30px 18px", gap: 2 }}>
          <div style={{ ...flex, fontSize: 16, fontWeight: 600, letterSpacing: 6, color: c.primary }}>PARA</div>
          <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: data.guestName.length > 28 ? 32 : 40, lineHeight: 1.15, color: c.text }}>{data.guestName}</div>
          {data.partySize && <div style={{ ...flex, marginTop: 6, fontSize: 18, fontWeight: 600, letterSpacing: 2, color: c.primary }}>{data.partySize.toUpperCase()}</div>}
        </div>

        <div style={{ ...column, flex: 1, justifyContent: "center", gap: 30 }}>
        {data.date && (
          <div style={{ ...flex, gap: 14 }}>
            {[[data.date.weekday.toUpperCase(), data.date.day], ["MÊS", data.date.month], ["ANO", data.date.year]].map(([label, value]) => (
              <div key={label} style={{ ...column, alignItems: "center", flex: 1, border: `2px solid ${c.primary}45`, borderRadius: 20, padding: "14px 4px", gap: 4 }}>
                <div style={{ ...flex, fontSize: 15, fontWeight: 600, letterSpacing: 3, color: c.primary }}>{label}</div>
                <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: value.length > 4 ? 32 : 44, lineHeight: 1.1, color: c.text }}>{value}</div>
              </div>
            ))}
          </div>
        )}

        {data.moments.length > 0 ? (
          <div style={{ ...column, gap: 18 }}>
            {data.moments.map((m, i) => (
              <div key={i} style={{ ...flex, gap: 18, alignItems: "flex-start" }}>
                <div style={{ ...flex, width: 86, flexShrink: 0, fontSize: 24, fontWeight: 600, color: c.primary }}>{m.time}</div>
                <div style={{ ...column, flex: 1, gap: 2 }}>
                  <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: 26, lineHeight: 1.2 }}>{m.title}</div>
                  {m.place && <div style={{ ...flex, fontSize: 19, lineHeight: 1.3, color: c.muted }}>{m.place}</div>}
                </div>
              </div>
            ))}
            {data.moreMoments > 0 && (
              <div style={{ ...flex, fontSize: 18, fontStyle: "normal", color: c.muted }}>
                {`e mais ${data.moreMoments} ${data.moreMoments === 1 ? "momento" : "momentos"} no convite`}
              </div>
            )}
          </div>
        ) : data.venue ? (
          <div style={{ ...flex, alignItems: "center", gap: 12, fontSize: 24, color: c.text }}>
            <svg width="26" height="26" viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke={c.primary} strokeWidth="2" /><circle cx="12" cy="10" r="2.5" fill={c.primary} /></svg>
            <div style={flex}>{data.venue}</div>
          </div>
        ) : null}

        {data.table && <TableStub table={data.table} c={c} heading={heading} />}
        </div>

        <div style={{ ...column, gap: 18 }}>
          {data.note && (
            <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 25, lineHeight: 1.4, color: c.text }}>“{data.note}”</div>
          )}
          <div style={{ ...column, gap: 4, padding: "18px 22px", borderRadius: 20, background: c.card, border: `2px solid ${c.primary}35` }}>
            <div style={{ ...flex, fontSize: 16, fontWeight: 600, letterSpacing: 4, color: c.primary }}>CONFIRME A SUA PRESENÇA</div>
            <div style={{ ...flex, fontSize: data.link.length > 48 ? 18 : 21, fontWeight: 600, color: c.text, wordBreak: "break-all" }}>{data.link}</div>
            {data.deadline && <div style={{ ...flex, fontSize: 17, color: c.muted }}>{data.deadline}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// The wax seal: shapes as in src/components/invite/WaxSeal.tsx, flat-filled.
const PETAL = "M0 0C-8-5-13-17-7-26C-4-30 0-28 0-25C0-28 4-30 7-26C13-17 8-5 0 0Z";
const LEAF = "M0 0C9-9 29-11 46 0C29 11 9 9 0 0Z";
const WREATH: [number, number, number, number][] = [
  [141, 196, 125, 0], [120, 201, 209, 1], [97, 201, 153, 2], [76, 195, 237, 0], [56, 184, 181, 1], [40, 169, 265, 2],
  [27, 150, 209, 0], [20, 129, 293, 1], [18, 107, 237, 2], [22, 85, 321, 0], [30, 64, 265, 1], [44, 46, 349, 2],
  [61, 32, 293, 0], [82, 23, 377, 1], [104, 18, 321, 2], [126, 19, 405, 0],
];
const FLOWERS: [number, number, number, number][] = [[64, 190, 120, 0.78], [18, 110, 180, 1], [71, 27, 245, 0.78]];
const DRIPS: [number, number, number][] = [[110, 58, 8], [146, 72, 7], [162, 108, 8], [150, 146, 6], [114, 162, 9], [74, 150, 7], [58, 112, 8], [72, 74, 6], [128, 60, 5], [60, 92, 5]];

function Seal({ initials, wax }: { initials: string[]; wax: string }) {
  const size = 300;
  const tones = ["#8FA27F", "#B5C4A6", wax];
  return (
    <div style={{ ...flex, position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 220 220" style={{ position: "absolute", top: 0, left: 0 }}>
        {WREATH.map(([x, y, rot, tone], i) => <path key={i} d={LEAF} fill={tones[tone]} transform={`translate(${x} ${y}) rotate(${rot}) scale(.78)`} />)}
        {FLOWERS.map(([x, y, rot, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} fill="#F5E6C6" stroke="#E2C99B" strokeWidth="0.8" />)}
            <circle r="5" fill={wax} />
          </g>
        ))}
        <circle cx="110" cy="110" r="56" fill={wax} />
        {DRIPS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={wax} />)}
        <circle cx="100" cy="98" r="40" fill="#ffffff" fillOpacity="0.12" />
        <circle cx="110" cy="110" r="44" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="2 3" />
      </svg>
      <div style={{ ...flex, position: "absolute", top: 0, left: 0, width: size, height: size, alignItems: "center", justifyContent: "center", fontFamily: SCRIPT, fontSize: initials.length > 1 ? 40 : 56, color: "#FFF6EE" }}>
        {initials.join(" & ")}
      </div>
    </div>
  );
}

function TableStub({ table, c, heading }: { table: NonNullable<SealInviteData["table"]>; c: SealInviteData["colors"]; heading: string }) {
  const seats = table.seats ? layoutSeats(table.seats.capacity, table.seats.seated, table.seats.mine) : [];
  const chair = Math.max(6, Math.min(13, 70 / Math.max(1, seats.length)));
  return (
    <div style={{ ...flex, alignItems: "center", gap: 22, padding: "16px 22px", borderRadius: 20, border: `2px dashed ${c.primary}55` }}>
      {table.seats && (
        <svg width="120" height="120" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="27" fill={`${c.primary}1F`} stroke={`${c.primary}66`} strokeWidth="1" />
          {seats.map((s, i) => (
            <circle key={i} cx={s.x * 100} cy={s.y * 100} r={chair / 2} fill={s.kind === "mine" ? c.primary : s.kind === "taken" ? `${c.primary}40` : c.card} stroke={s.kind === "mine" ? c.primary : `${c.primary}88`} strokeWidth="1" />
          ))}
        </svg>
      )}
      <div style={{ ...column, gap: 2 }}>
        <div style={{ ...flex, fontSize: 16, fontWeight: 600, letterSpacing: 5, color: c.primary }}>MESA</div>
        <div style={{ ...flex, fontFamily: heading, fontWeight: 700, fontSize: table.name.length > 22 ? 28 : 36, lineHeight: 1.15 }}>{table.name}</div>
        {table.seats && <div style={{ ...flex, fontSize: 19, color: c.muted }}>{seatsCaption(table.seats.mine)}</div>}
      </div>
    </div>
  );
}
