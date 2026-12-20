"use client";
import type { ReactNode } from "react";
import { FileText, Image as ImageIcon, Loader2, Send } from "lucide-react";
import RsvpCardPreview from "../RsvpCardPreview";
import { useBusyAction } from "@/hooks/useBusyAction";

const PREVIEW_COLORS = { primary: "hsl(var(--p))", muted: "hsl(var(--fg2))", border: "hsl(var(--border))" };
const ROW_BUTTON: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.85rem", padding: "0.7rem" };

interface GuestImageFieldProps {
  testId: string;
  label: string;
  description: string;
  /** Under the description, e.g. a note that the guest hasn't confirmed. */
  note?: ReactNode;
  /** The image's owner-only route; `?format=png|pdf` downloads it. */
  src: string;
  preview?: { alt: string; linkLabel: string; testId: string };
  /** A WhatsApp send under the downloads, shown only when given. */
  send?: { onSend: () => Promise<void>; label: string; title: string; testId: string };
}

/** One of the guest's images (the invitation, the confirmation card): a preview, its PNG/PDF downloads and an optional WhatsApp send. */
export default function GuestImageField({ testId, label, description, note, src, preview, send }: GuestImageFieldProps) {
  const [sending, runSend] = useBusyAction();
  return (
    <div className="field" data-testid={testId}>
      <label className="label">{label}</label>
      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0 0 0.6rem", lineHeight: 1.4 }}>
        {description}
      </p>
      {note}
      <RsvpCardPreview src={src} colors={PREVIEW_COLORS} {...preview} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        {([["png", "Foto", ImageIcon], ["pdf", "PDF", FileText]] as const).map(([format, formatLabel, Icon]) => (
          <a
            key={format}
            href={`${src}?format=${format}`}
            download
            className="btn btn-ghost"
            style={{ ...ROW_BUTTON, textDecoration: "none" }}
          >
            <Icon size={15} /> {formatLabel}
          </a>
        ))}
      </div>
      {send && (
        <button
          type="button"
          onClick={() => runSend(send.onSend)}
          disabled={sending}
          className="btn btn-ghost"
          data-testid={send.testId}
          style={{ ...ROW_BUTTON, width: "100%", marginTop: "0.75rem" }}
          title={send.title}
        >
          {sending ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
          {send.label}
        </button>
      )}
    </div>
  );
}
