import React, { useId } from "react";
import type { InviteColors } from "@/lib/invitations";
import { printPattern } from "../cloth/prints";
import { deepForWhite, mixed } from "@/lib/contrast";

/**
 * What the toybox layout ("Boneca") is drawn with: the box's cardboard, a satin
 * bow and a doll's things. A doll of our own: never a brand's name, lettering,
 * logo or doll.
 */

export const WHITE = "#FFFFFF";
export const PLUM = "#3A0B24";
/** The steel of rails and hangers, seen on a light page and a dark one. */
export const STEEL = "#7F8DA3";
export const SILVER = "linear-gradient(135deg, #F4F7FB, #AEBACB 42%, #E9EEF5 58%, #93A1B5)";

/** The box: the invitation's main colour, deep enough for white to read on it. */
export const boxColour = (c: Pick<InviteColors, "primary">) => deepForWhite(c.primary);

/** The ribbon, and whatever else is a pale version of the box: a blue box isn't tied in pink. */
export const satin = (c: Pick<InviteColors, "primary">) => mixed(boxColour(c), WHITE, 0.2);
/** Where a photo will be: the plastic of the window. */
export const plastic = (c: Pick<InviteColors, "primary">) => { const pale = mixed(boxColour(c), WHITE, 0.13); return `linear-gradient(115deg, ${pale} 30%, #FFFFFF 30% 42%, ${pale} 42% 48%, #FFFFFF 48% 52%, ${pale} 52%)`; };

/** The invitation's colours for something printed on the box itself, the same in both themes. */
export function onBox(c: InviteColors): InviteColors {
  const box = boxColour(c);
  return { ...c, bg: box, card: box, primary: WHITE, secondary: WHITE, text: WHITE, muted: WHITE, onPrimary: PLUM, onFill: PLUM };
}

/** A satin bow, 200 by 130, its knot at 100,48. */
export function Bow({ colour = WHITE, fold, className, style }: { colour?: string; fold: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg data-testid="bow" aria-hidden="true" viewBox="0 0 200 130" className={className} style={{ display: "block", overflow: "visible", ...style }}>
      <path d="M92 52L52 126L74 114L86 128L106 58ZM108 52L148 126L126 114L114 128L94 58Z" fill={colour} />
      <path d="M92 52L74 114L86 128L106 58ZM108 52L126 114L114 128L94 58Z" fill={fold} />
      <path d="M100 48C70 0 14-6 6 22C-2 58 56 74 100 48ZM100 48C130 0 186-6 194 22C202 58 144 74 100 48Z" fill={colour} />
      <path d="M96 48C70 26 38 18 24 32C40 56 72 58 96 48ZM104 48C130 26 162 18 176 32C160 56 128 58 104 48Z" fill={fold} />
      <rect x="82" y="30" width="36" height="38" rx="12" fill={colour} />
      <path d="M92 34Q96 48 92 64M107 34Q103 48 107 64" stroke={fold} strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

const svg = (viewBox: string, style: React.CSSProperties | undefined, children: React.ReactNode) => (
  <svg aria-hidden="true" viewBox={viewBox} style={{ display: "block", ...style }}>{children}</svg>
);

export const Shoes = ({ satin: SATIN, style }: { satin: string; style?: React.CSSProperties }) => svg("0 0 120 100", style, <>
  {[0, 1].map((i) => (
    <g key={i} transform={i ? "translate(22 34)" : "translate(2 2)"}>
      <path d="M6 8C20 6 30 18 44 30C56 40 74 40 84 46C92 51 92 58 84 58H60C42 58 32 44 18 36L16 60H8Z" fill={i ? WHITE : SATIN} />
      <path d="M6 8C20 6 30 18 44 30L36 40C26 30 18 26 7 26Z" fill={i ? SATIN : WHITE} />
      <circle cx="66" cy="42" r="6" fill={PLUM} />
    </g>
  ))}
</>);

/** A palm basket, as they're woven in Inhambane. */
export const Bag = ({ satin: SATIN, style }: { satin: string; style?: React.CSSProperties }) => svg("0 0 120 100", style, <>
  <path d="M34 42C34 2 86 2 86 42" fill="none" stroke={SATIN} strokeWidth="7" strokeLinecap="round" />
  <path d="M10 38H110L98 90Q97 95 92 95H28Q23 95 22 90Z" fill={WHITE} />
  <path d="M14 52L22 44L30 52L38 44L46 52L54 44L62 52L70 44L78 52L86 44L94 52L102 44L107 50M20 76L28 68L36 76L44 68L52 76L60 68L68 76L76 68L84 76L92 68L100 76" fill="none" stroke={PLUM} strokeWidth="4" strokeLinejoin="round" />
  <path d="M15 60H105" stroke={SATIN} strokeWidth="6" />
</>);

export const Glasses = ({ style }: { style?: React.CSSProperties }) => {
  const heart = "M0 34C-34 12-32-22-12-22C-4-22 0-14 0-10C0-14 4-22 12-22C32-22 34 12 0 34Z";
  return svg("0 0 140 80", style, <>
    <path d="M60 32Q70 24 80 32M12 26L2 18M128 26L138 18" stroke={WHITE} strokeWidth="7" strokeLinecap="round" fill="none" />
    {[36, 104].map((x) => <g key={x} transform={`translate(${x} 38)`}><path d={heart} fill={PLUM} stroke={WHITE} strokeWidth="8" strokeLinejoin="round" /><path d="M-15-8Q-14-14-9-14" stroke={WHITE} strokeWidth="4" strokeLinecap="round" fill="none" /></g>)}
  </>);
};

/** Two little ties that hold something to the card. */
export const Ties = () => (
  <>
    {(["left", "right"] as const).map((side) => (
      <span key={side} aria-hidden="true" style={{ position: "absolute", [side]: "0.7rem", top: "50%", width: 11, height: 4, borderRadius: 4, background: WHITE, opacity: 0.8, transform: `rotate(${side === "left" ? -24 : 24}deg)` }} />
    ))}
  </>
);

/** The outfits on the rail, one per moment, in turn. */
const HANGER = <path d="M60 6C60-4 74-2 72 7C71 13 60 12 60 20L20 38H100L60 20" fill="none" stroke={STEEL} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />;
export function Outfit({ index, colour, satin: SATIN, style }: { index: number; colour: string; satin: string; style?: React.CSSProperties }) {
  // Capulana prints of our own (cloth/prints.ts), dyed in the box's colour.
  const id = useId();
  const print = (i: number) => `url(#${id}${i})`;
  const prints = [1, 2].map((i) => printPattern(id + i, i, colour, 0.34, [SATIN, WHITE, PLUM])).join("");
  const clothes = [
    // A day dress, its skirt a capulana.
    <g key="dress"><path d="M34 32Q44 44 60 44Q76 44 86 32L94 40Q84 58 84 74H36Q36 58 26 40Z" fill={colour} /><path d="M36 74H84L106 144Q60 158 14 144Z" fill={print(1)} /><path d="M35 70H85V80H35Z" fill={WHITE} /></g>,
    // A jacket, and a capulana skirt to dance in.
    <g key="jacket"><path d="M40 84H80L100 138H20Z" fill={print(2)} /><path d="M34 30L10 52L14 92H28L32 62V92H88V62L92 92H106L110 52L86 30L60 48Z" fill={SATIN} /><path d="M60 48V92" stroke={colour} strokeWidth="4" /><path d="M34 30L60 48L86 30L78 28L60 38L42 28Z" fill={colour} /></g>,
    // The gown, for the cake.
    <g key="gown"><path d="M42 34Q50 46 60 42Q70 46 78 34L82 76H38Z" fill={colour} /><path d="M38 76H82Q116 108 114 150Q60 162 6 150Q4 108 38 76Z" fill={colour} /><path d="M46 82Q26 114 26 153M60 82V156M74 82Q94 114 94 153" stroke={SATIN} strokeWidth="5" fill="none" /><path d="M60 70C44 58 34 66 38 74C42 82 56 80 60 74C64 80 78 82 82 74C86 66 76 58 60 70Z" fill={WHITE} /></g>,
    // Something soft, for afterwards.
    <g key="top"><path d="M34 30L8 46L16 78L32 70V96H88V70L104 78L112 46L86 30Q60 52 34 30Z" fill={WHITE} stroke={SATIN} strokeWidth="4" /><path d="M60 88C40 74 46 58 54 60Q59 61 60 66Q61 61 66 60C74 58 80 74 60 88Z" fill={colour} /><path d="M34 98H86L92 146H66L60 112L54 146H28Z" fill={colour} /></g>,
  ];
  return <svg data-testid="outfit" aria-hidden="true" viewBox="0 -4 120 166" style={{ display: "block", overflow: "visible", ...style }}><defs dangerouslySetInnerHTML={{ __html: prints }} />{HANGER}{clothes[index % clothes.length]}</svg>;
}
