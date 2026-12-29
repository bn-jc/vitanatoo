"use client";
import { useRef } from "react";
import { X } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { useDialogA11y } from "@/hooks/useDialogA11y";

/** The invitation being made, whole and to be opened as a guest would. It reads the same stored invitation as the picture (showInPreview()). */
export default function FullPreview({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(ref, true, onClose);
  return (
    <Portal>
      <div ref={ref} role="dialog" aria-modal="true" aria-label="O seu convite" tabIndex={-1} className="onb-full">
        <div className="onb-full-bar">
          <span>Assim o veem os convidados</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /> Fechar</button>
        </div>
        <iframe src="/onboarding/preview" title="O seu convite" />
      </div>
    </Portal>
  );
}
