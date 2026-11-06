"use client";
import { CheckCircle2 } from "lucide-react";

/**
 * The invitation header's publish switch. A draft shows the primary
 * "Publicar"; once published it's a secondary button with a green check, so
 * the header keeps the one button pair instead of a third, green-filled look.
 */
export default function PublishToggleButton({ published, onToggle }: { published: boolean; onToggle: () => void }) {
  return published ? (
    <button type="button" className="btn btn-ghost btn-sm" onClick={onToggle} title="Publicado: carregue para voltar a rascunho">
      <CheckCircle2 size={15} aria-hidden="true" style={{ color: "hsl(var(--ok))" }} /> Publicado
    </button>
  ) : (
    <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} onClick={onToggle}>
      Publicar
    </button>
  );
}
