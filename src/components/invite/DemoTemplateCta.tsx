"use client";
import Link from "next/link";
import { Copy, Heart } from "lucide-react";
import type { InviteColors } from "@/lib/invitations";
import { templatesFor, type Template } from "@/lib/templates";
import { trackSalesContact } from "@/lib/posthog-client";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl } from "@/lib/instance-mode";
import { fromDemoPath } from "@/lib/safe-next-path";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { invitationType } from "@/lib/invitation-types";

// Beside the light/dark button (.invite-theme-toggle, 3rem wide in the corner), level with it.
const CORNER: React.CSSProperties = { position: "fixed", top: "1rem", right: "4.6rem", height: "3rem", display: "flex", alignItems: "center", zIndex: 50 };

/**
 * A demo's call to action. On a couple's own instance the owner copies the
 * demo straight into a new draft invitation; on the shared app a visitor makes
 * their own invitation on this template, the account last (/criar-convite goes
 * to their dashboard when they're logged in); on the marketing site (no accounts, no DB) the same
 * button asks us for this model instead.
 */
export default function DemoTemplateCta({ demoSlug, tmpl, c }: { demoSlug: string; tmpl: Template; c: InviteColors }) {
  const instance = useInstance();
  const style: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: "0.4rem", whiteSpace: "nowrap", padding: "0.55rem 0.95rem", borderRadius: "999px", background: c.primary, color: c.onFill ?? "#fff", textDecoration: "none", fontSize: "0.82rem", fontWeight: 600, boxShadow: `0 4px 18px ${c.primary}50`, touchAction: "manipulation", WebkitTapHighlightColor: "transparent" };

  if (instance.mode === "marketing") {
    const event = invitationType(DEMO_INVITATIONS[demoSlug]) === "birthday" ? "a nossa festa de aniversário" : "o nosso casamento";
    const href = buildSalesContactUrl(instance.sales, `Olá! Gostaria do modelo ${tmpl.name} (${demoSlug}) para ${event}.`);
    if (!href) return null;
    return (
      <div className="demo-template-cta" style={CORNER}>
        <a href={href} target="_blank" rel="noopener noreferrer" style={style} onClick={() => trackSalesContact("demo", { demoSlug, templateId: tmpl.id })}>
          <Heart size={15} /> Quero Este Modelo
        </a>
      </div>
    );
  }
  // A template no longer offered can only be had by copying its demo.
  const offered = templatesFor(invitationType(DEMO_INVITATIONS[demoSlug])).some((t) => t.id === tmpl.id);
  const path = instance.mode === "platform" && offered ? `/criar-convite?template=${encodeURIComponent(tmpl.id)}` : fromDemoPath(demoSlug);
  return (
    <div className="demo-template-cta" style={CORNER}>
      <Link href={path} style={style}>
        <Copy size={15} /> Usar Este Modelo
      </Link>
    </div>
  );
}
