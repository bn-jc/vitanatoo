"use client";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl } from "@/lib/instance-mode";
import SalesContactLink from "@/components/marketing/SalesContactLink";

/** Our WhatsApp, for whoever gets stuck. It opens apart, so the form stays as it is. */
export default function AuthHelp({ message, placement }: { message: string; placement: "signup" | "login" }) {
  const href = buildSalesContactUrl(useInstance().sales, message);
  if (!href) return null;
  return (
    <p style={{ margin: 0, textAlign: "center", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
      Precisa de ajuda?{" "}
      <SalesContactLink href={href} placement={placement} style={{ display: "inline-block", padding: "0.75rem 0.25rem", color: "hsl(var(--p))", fontWeight: 700 }}>Fale connosco</SalesContactLink>
    </p>
  );
}
