import { useMemo, useState } from "react";
import { isMissingPlace } from "@/lib/event-place";
import { ESSENTIALS_ASIDE, readIdeaTiming, recommendedEssentials, saveIdeaTiming } from "@/lib/idea-timing";
import type { InstanceMode } from "@/lib/instance-mode";
import type { Invitation } from "@/lib/invitations";

/**
 * What the dashboard recommends before anything else (EssentialsCard), and
 * putting it aside. None while the place is still being asked (PlaceStep):
 * nothing is suggested beside it.
 */
export function useEssentials(inv: Invitation | null, hasGuests: boolean, mode: InstanceMode) {
  const [aside, setAside] = useState(false);
  const essentials = useMemo(
    () => (!inv || aside || (isMissingPlace(inv) && !hasGuests) ? [] : recommendedEssentials(inv, mode)),
    [inv, aside, hasGuests, mode],
  );
  const dismiss = () => {
    // Closing the "it's all there" note puts nothing aside.
    if (!inv || essentials.length === 0) return;
    const timing = readIdeaTiming(inv.id);
    saveIdeaTiming(inv.id, { ...timing, putAside: [...timing.putAside, ESSENTIALS_ASIDE] });
    setAside(true);
  };
  return { essentials, dismiss };
}
