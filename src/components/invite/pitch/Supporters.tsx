import React from "react";
import { mixed } from "@/lib/contrast";
import { printPattern } from "../cloth/prints";
import { WHITE, onShirt } from "./football";

const SKIN = ["#6A3D27", "#8A5638", "#54301F", "#7A4A2E", "#94613F"];
const HAIR = "#17100E";
/** One place along the rail, and how many there are: enough for a wide screen, the middle always in the middle. */
const SEAT = 74;
const SEATS = 31;

/** A supporter from the chest up, their face around 0,0. */
function Supporter({ i, team, ink, cloth }: { i: number; team: string; ink: string; cloth: string }) {
  const skin = SKIN[(i * 3) % SKIN.length];
  const up = i % 5 === 1 || i % 5 === 3;
  const shirt = i % 3 === 1 ? WHITE : team;
  return (
    <g transform={`translate(${i * SEAT + SEAT / 2} ${[64, 56, 68, 54, 62, 58, 66][i % 7]})`}>
      {up && <path d="M-22 46L-32 6L-27-28M22 46L32 6L27-28" fill="none" stroke={skin} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />}
      <path d="M-34 90V46Q-34 30-14 27H14Q34 30 34 46V90Z" fill={shirt} stroke={shirt === WHITE ? team : ink} strokeWidth="2.5" />
      <path d="M-8 12H8V30Q0 38-8 30Z" fill={skin} />
      {i % 6 === 0 && <circle cy="-7" r="25" fill={HAIR} />}
      <path d="M-17-6C-17 12-9 21 0 21S17 12 17-6 9-22 0-22-17-15-17-6Z" fill={skin} />
      {i % 6 === 0 ? <path d="M-18-4Q-18-23 0-23T18-4Q10-15 0-15T-18-4Z" fill={HAIR} />
        : i % 6 === 2 || i % 6 === 5 ? <><path d="M-19-6Q-22-34 0-34T19-6Q0-18-19-6Z" fill={cloth} /><circle cx="10" cy="-33" r="8" fill={cloth} /></>
        : i % 6 === 3 ? <><path d="M-18-8Q-18-27 0-27T18-8Z" fill={ink} /><path d="M-2-8H26V-4H-2Z" fill={ink} /></>
        : <path d="M-18-3Q-19-26 0-26T18-3Q15-14 0-14T-18-3Z" fill={HAIR} />}
      <path d="M-10 0q3 3 6 0M4 0q3 3 6 0" fill="none" stroke="#1A0F0B" strokeWidth="2" strokeLinecap="round" />
      {up ? <path d="M-7 7Q0 18 7 7Z" fill={WHITE} stroke="#4A2018" strokeWidth="1.2" /> : <path d="M-6 9Q0 15 6 9" fill="none" stroke="#3A1810" strokeWidth="2" strokeLinecap="round" />}
    </g>
  );
}

/** The supporters at the rail, on the grass's edge: their capulanas hang over it in the team's colour and white. */
export default function Supporters({ team }: { team: string }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = mixed(team, "#000000", 0.45);
  const soft = mixed(team, "#FFFFFF", 0.35);
  const light = onShirt(team) === WHITE;
  const inks: [string, string, string] = light ? [WHITE, soft, ink] : [ink, WHITE, ink];
  const prints = [0, 1, 2, 3].map((i) => printPattern(`${id}${i}`, i, i % 2 ? WHITE : team, [0.52, 0.5, 0.56, 0.6][i], i % 2 ? [team, soft, ink] : inks)).join("");
  const width = SEAT * SEATS;
  const cloths = 15;
  const each = width / cloths;
  return (
    <div data-testid="supporters" aria-hidden="true" style={{ display: "flex", justifyContent: "center", overflow: "hidden", position: "relative", marginTop: -106 }}>
      <svg width={width} height="188" viewBox={`0 0 ${width} 188`} style={{ flexShrink: 0, display: "block" }}>
        <defs dangerouslySetInnerHTML={{ __html: prints }} />
        {Array.from({ length: SEATS }, (_, i) => <Supporter key={i} i={i} team={team} ink={ink} cloth={`url(#${id}${i % 4})`} />)}
        {/* The wall the rail stands on, down to where the page begins. */}
        <path d={`M0 106H${width}V188H0Z`} fill={mixed(team, "#000000", 0.32)} />
        <path d={`M0 108H${width}`} stroke="#14161F" strokeWidth="9" />
        {Array.from({ length: cloths }, (_, i) => {
          const x = i * each, w = each - 9, drop = [172, 180, 168, 177][i % 4];
          // Hung by hand: the hem runs in folds.
          const d = `M${x} 100H${x + w}V${drop}${[5, 4, 3, 2, 1, 0].map((k) => `Q${x + (w * (k + 0.5)) / 6} ${drop + (k % 2 ? -5 : 8)} ${x + (w * k) / 6} ${drop}`).join("")}Z`;
          return (
            <g key={i}>
              <path d={d} fill={`url(#${id}${i % 4})`} stroke={ink} strokeWidth="1.5" />
              {[1, 3, 5].map((k) => <path key={k} d={`M${x + (w * k) / 6} 112L${x + (w * (k + 0.35)) / 6} ${drop - 3}L${x + (w * (k + 1)) / 6} ${drop}L${x + (w * (k + 0.7)) / 6} 112Z`} fill="#000000" opacity="0.2" />)}
              <path d={`M${x} 100H${x + w}V111H${x}Z`} fill="#000000" opacity="0.16" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
