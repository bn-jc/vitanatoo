"use client";
import type { ReactNode } from "react";
import { useInstance } from "@/lib/InstanceContext";

/**
 * Shown where the owner writes a WhatsApp text, on an instance that sends
 * through Meta's Cloud API: there each message goes as one of the couple's
 * approved templates (src/lib/whatsapp-meta-templates.ts), not as the text
 * written here. Renders nothing otherwise.
 */
export default function WhatsAppTemplatesNote({ children }: { children: ReactNode }) {
  const { whatsAppTemplates } = useInstance();
  if (!whatsAppTemplates) return null;
  return (
    <div
      role="note"
      style={{
        padding: "0.85rem 1.1rem",
        borderRadius: "1rem",
        border: "1px solid hsl(210 80% 55% / 0.35)",
        background: "hsl(210 80% 55% / 0.08)",
        fontSize: "0.82rem",
        lineHeight: 1.45,
      }}
    >
      ℹ️ {children}
    </div>
  );
}
