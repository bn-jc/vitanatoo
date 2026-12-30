"use client";
import { useRef } from "react";
import { X } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { useDialogA11y } from "@/hooks/useDialogA11y";

/** The invitation being made, whole and to be opened as a guest would. It reads the same stored invitation as the picture (showInPreview()). */
export default function FullPreview({ save, onSave, onClose }: {
  /** What the step's own button says: having seen it whole, they can go straight on. */
  save: string;
  onSave: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(ref, true, onClose);
  // Closed first: closing takes its own history entry away (useDialogA11y), and
  // only then on to the next page, so back from there takes one step, not two.
  const goOn = () => {
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      window.removeEventListener("popstate", go);
      onSave();
    };
    window.addEventListener("popstate", go);
    // That step back may be one the invitation inside took: go on all the same.
    window.setTimeout(go, 400);
    onClose();
  };
  // Escape works from inside the invitation too, unless something open in it (a photo, a window) takes it first.
  const closeFromInside = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    const inside = e.currentTarget.contentDocument;
    inside?.addEventListener("keydown", (key) => {
      if (key.key === "Escape" && !inside.querySelector('[role="dialog"]')) onClose();
    });
  };
  return (
    <Portal>
      <div ref={ref} role="dialog" aria-modal="true" aria-label="O seu convite" tabIndex={-1} className="onb-full">
        <div className="onb-full-bar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /> Fechar</button>
          <span className="onb-full-title">Assim o veem os convidados</span>
          <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} onClick={goOn}>{save}</button>
        </div>
        <iframe src="/onboarding/preview" title="O seu convite" onLoad={closeFromInside} />
      </div>
    </Portal>
  );
}
