"use client";
import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { useInviteLayout } from "./InviteLayoutContext";
import { boldColour } from "./bold";
import { CakeSlice } from "./candles/cake";
import { Bow, boxColour, satin } from "./toybox/doll";
import { EARTH, WOOD } from "./trail/Safari";
import { GoalAndBall } from "./pitch/football";
import { Panel, SpeedLines, spotColour, INK } from "./panels/manga";
import { SpinningDisc } from "./vinyl/SpinningDisc";

/**
 * What makes the answer's card a thing from its layout's world: the tent's
 * poles, flaps and ground, the bow its tag hangs from, the record on its way
 * out, the guest's slice of the cake, the goal they score in, the ink of the big scene. Behind the card's words (its z-index is under them, `.rsvp-card` isolates).
 */
export default function RsvpProps({ c, confirmed = false }: { c: InviteColors; confirmed?: boolean }) {
  const layout = useInviteLayout();
  if (layout === "toybox") {
    return <Bow colour={boxColour(c)} fold={satin(c)} style={{ position: "absolute", zIndex: 1, left: "50%", bottom: "calc(100% + 0.6rem)", width: 132, marginLeft: -66 }} />;
  }
  if (layout === "candles") return <CakeSlice c={c} saved={confirmed} />;
  if (layout === "pitch") return <GoalAndBall scored={confirmed} />;
  if (layout === "panels") {
    return (
      <Panel shape="polygon(0 26px, 100% 0, 100% calc(100% - 26px), 0 100%)" line={c.text} bg={INK} style={{ position: "absolute", inset: 0, zIndex: -1 }}>
        <SpeedLines colour={spotColour(c)} style={{ inset: "-9% -16%", width: "132%", height: "118%" }} />
      </Panel>
    );
  }
  if (layout === "vinyl") {
    return (
      <div aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: "100%", width: "min(74vw, 18rem)", height: "min(37vw, 9rem)", transform: "translateX(-50%)", overflow: "hidden" }}>
        <SpinningDisc labelColour={boldColour(c)} />
      </div>
    );
  }
  if (layout !== "trail") return null;
  const under: React.CSSProperties = { position: "absolute", zIndex: -1 };
  return (
    <div aria-hidden="true" data-testid="tent">
      {/* The flag, over the roof (.rsvp-card::before). */}
      <span style={{ position: "absolute", left: "calc(50% - 2.5px)", bottom: "calc(100% + 7.2rem)", width: 5, height: "2.6rem", background: WOOD }} />
      <span style={{ position: "absolute", left: "calc(50% + 2px)", bottom: "calc(100% + 8.6rem)", width: "2.3rem", height: "1.25rem", background: "#FFC94A", clipPath: "polygon(0 0, 100% 50%, 0 100%)" }} />
      {(["left", "right"] as const).map((side) => (
        <React.Fragment key={side}>
          {/* The flap tied back, and the pole it hangs by. */}
          <span style={{ ...under, [side]: 0, top: 0, width: "24%", height: "9rem", background: "rgba(0,0,0,0.2)", clipPath: side === "left" ? "polygon(0 0, 100% 0, 34% 62%, 0 100%)" : "polygon(0 0, 100% 0, 100% 100%, 66% 62%)" }} />
          <span style={{ position: "absolute", [side]: "-0.6rem", top: 0, bottom: "-0.2rem", width: "0.6rem", background: WOOD }} />
        </React.Fragment>
      ))}
      <span style={{ position: "absolute", left: "-1.1rem", right: "-1.1rem", top: "calc(100% - 1px)", height: "0.9rem", borderRadius: "1rem 1rem 0 0", background: EARTH, boxShadow: "inset 0 3px 0 #6E8A3C" }} />
    </div>
  );
}
