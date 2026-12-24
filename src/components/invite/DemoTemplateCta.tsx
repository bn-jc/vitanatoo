"use client";
import Link from "next/link";
import { Copy, Heart } from "lucide-react";
import type { InviteColors } from "@/lib/invitations";
import type { Template } from "@/lib/templates";
import { trackSalesContact } from "@/lib/posthog-client";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl, isBrandSite } from "@/lib/instance-mode";

// Beside the light/dark button (.invite-theme-toggle, 3rem wide in the corner), level with it.
const CORNER: React.CSSProperties = { position: "fixed", top: "1rem", right: "4.6rem", height: "3rem", display: "flex", alignItems: "center", zIndex: 50 };

/**
 * A demo's call to action. On a couple's own instance the owner copies the
 * demo straight into a new draft invitation; on the brand site (no owner, no
 * DB) the same button asks us for this model instead.
 */
export default function DemoTemplateCta({ demoSlug, tmpl, c }: { demoSlug: string; tmpl: Template; c: InviteColors }) {
  const instance = useInstance();
  const style: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: "0.4rem", whiteSpace: "nowrap", padding: "0.55rem 0.95rem", borderRadius: "999px", background: c.primary, color: c.onFill ?? "#fff", textDecoration: "none", fontSize: "0.82rem", fontWeight: 600, boxShadow: `0 4px 18px ${c.primary}50`, touchAction: "manipulation", WebkitTapHighlightColor: "transparent" };

  if (isBrandSite(instance.mode)) {
    const href = buildSalesContactUrl(instance.sales, `Olá! Gostaria do modelo ${tmpl.name} (${demoSlug}) para o nosso casamento.`);
    if (!href) return null;
    return (
      <div className="demo-template-cta" style={CORNER}>
        <a href={href} target="_blank" rel="noopener noreferrer" style={style} onClick={() => trackSalesContact("demo", { demoSlug, templateId: tmpl.id })}>
          <Heart size={15} /> Quero Este Modelo
        </a>
      </div>
    );
  }
  return (
    <div className="demo-template-cta" style={CORNER}>
      <Link href={`/dashboard/new/from-demo/${demoSlug}`} style={style}>
        <Copy size={15} /> Usar Este Modelo
      </Link>
    </div>
  );
}
