"use client";
import { CheckCircle2 } from "lucide-react";

/**
 * The invitation header's publish switch. A draft shows the primary
 * "Publicar"; once published it's a secondary button with a green check;
 * until the invitation says where it is and has guests (`readyToPublish()`) that
 * one is quiet, so the next step stands out instead. Published keeps the one button pair instead of
 * a third, green-filled look.
 */
export default function PublishToggleButton({ published, ready, onToggle }: { published: boolean; ready: boolean; onToggle: () => void }) {
  return published ? (
    <button type="button" className="btn btn-ghost btn-sm" onClick={onToggle} title="Publicado: carregue para voltar a rascunho">
      <CheckCircle2 size={15} aria-hidden="true" style={{ color: "hsl(var(--ok))" }} /> Publicado
    </button>
  ) : (
    <button type="button" className={`btn btn-sm ${ready ? "btn-primary" : "btn-ghost"}`} style={ready ? { color: "white" } : undefined} onClick={onToggle}>
      Publicar
    </button>
  );
}
