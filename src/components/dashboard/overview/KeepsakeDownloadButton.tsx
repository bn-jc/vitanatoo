"use client";
import { useState } from "react";
import { FileDown, Loader2, Lock } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

/**
 * "Exportar PDF": the whole invitation — opening, programme, story, photos
 * and the mural's messages — as an A4 PDF in its own look
 * (GET /api/invitations/[id]/keepsake). Drawing it takes a few seconds, so
 * the button fetches it (showing that it's working) and then saves it,
 * rather than being a plain link that seems to do nothing meanwhile.
 */
export default function KeepsakeDownloadButton({ invitationId, locked = false }: {
  invitationId: string;
  /** On the free plan (src/lib/plans.ts): leads to the plans (PlanNotice, on the same page) instead. */
  locked?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const { error } = useToast();

  const download = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/invitations/${invitationId}/keepsake`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileNameFrom(res.headers.get("Content-Disposition")) ?? "convite.pdf";
      a.hidden = true;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Give the browser a moment to start the download before letting go of it.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      error("Não foi possível exportar o PDF. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  if (locked) {
    return (
      <a href="#plano" className="btn btn-ghost" title="O PDF de recordação faz parte dos planos pagos">
        <Lock size={15} style={{ flexShrink: 0 }} aria-hidden /> Exportar PDF
        <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}> (planos pagos)</span>
      </a>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={download}
      disabled={busy}
      aria-busy={busy}
      title="Exportar o convite, as fotos e as felicitações em PDF"
    >
      {busy ? <Loader2 size={15} className="spin" style={{ flexShrink: 0 }} /> : <FileDown size={15} style={{ flexShrink: 0 }} />}
      {busy ? "A preparar…" : "Exportar PDF"}
    </button>
  );
}

/** The file name the server chose (its UTF-8 `filename*` first). */
function fileNameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      // Fall through to the plain name.
    }
  }
  return disposition.match(/filename="([^"]+)"/i)?.[1] ?? null;
}
