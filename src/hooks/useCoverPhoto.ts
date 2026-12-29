import { useEffect, useRef, useState } from "react";
import { coverReveal } from "@/lib/cover-focus";
import { warmFaceDetector } from "@/lib/face-detect";
import { saveInvitationResult, type Invitation } from "@/lib/invitations";
import { uploadFramedPhoto } from "@/lib/photo-upload";

/**
 * Adds the cover photo right where it's offered (the just-created invitation,
 * the dashboard's essentials and its picture): choose it and it's framed, saved and shown.
 * `input` goes on a hidden file input, `choose` on the button; `failed` is shown beside it (PhotoFailed).
 */
export function useCoverPhoto(inv: Invitation, onSaved: (inv: Invitation) => void, onAdded?: () => void) {
  const ref = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  // Why it failed, kept until they try again: a passing message is missed by whoever looked away.
  const [failed, setFailed] = useState<string | null>(null);
  // What else was saved while it uploaded stays as it is.
  const latest = useRef(inv);
  useEffect(() => { latest.current = inv; }, [inv]);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || progress !== null) return;
    setFailed(null);
    setProgress(0);
    try {
      const { url, focus } = await uploadFramedPhoto(file, "splashImage", setProgress);
      const saved = await saveInvitationResult({ id: inv.id, splashImage: url, splashFocus: focus, ...coverReveal(latest.current) });
      if ("error" in saved) throw new Error(saved.error);
      onAdded?.();
      onSaved({ ...latest.current, ...saved.invitation });
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "Não foi possível adicionar a foto.");
    } finally {
      setProgress(null);
    }
  };

  return {
    progress,
    busy: progress !== null,
    failed,
    choose: () => { warmFaceDetector(); ref.current?.click(); },
    input: { ref, type: "file", accept: "image/*", "aria-label": "Foto de capa", hidden: true, onChange } as const,
  };
}
