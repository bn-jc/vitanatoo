"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Database, Loader2, Mail, MessageCircle, MinusCircle, RefreshCw, XCircle } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import ThemeToggle from "@/components/ui/ThemeToggle";
import type { IntegrationStatus, IntegrationsStatusResult } from "@/lib/integrations";
import { muted, pageTitle, rowButton } from "./admin-styles";

const SERVICES = [
  { key: "whatsapp", label: "WhatsApp (Meta)", use: "Envia as mensagens e os códigos de entrada.", Icon: MessageCircle },
  { key: "storage", label: "Armazenamento (S3/R2)", use: "Guarda as fotos e a música.", Icon: Database },
  { key: "email", label: "Email (SMTP)", use: "Envia os avisos por email.", Icon: Mail },
] as const;

const indicator = { display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.85rem", minWidth: 0 } as const;

function Status({ status }: { status: IntegrationStatus | undefined }) {
  if (!status) return <span style={{ ...indicator, color: "hsl(var(--fg2))" }}><Loader2 size={14} className="spin" aria-hidden /> A verificar…</span>;
  if (status.state === "connected") return <span style={{ ...indicator, color: "hsl(var(--ok))" }}><CheckCircle2 size={14} aria-hidden /> Conectado</span>;
  if (status.state === "not_configured") return <span style={{ ...indicator, color: "hsl(var(--fg2))" }}><MinusCircle size={14} aria-hidden /> Não configurado</span>;
  return (
    <span style={{ ...indicator, color: "hsl(var(--error))" }}>
      <XCircle size={14} style={{ flexShrink: 0 }} aria-hidden />
      <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>Erro{status.detail ? `: ${status.detail}` : ""}</span>
    </span>
  );
}

async function load(): Promise<IntegrationsStatusResult | null> {
  const res = await fetch("/api/admin/integrations", { cache: "no-store" }).catch(() => null);
  return res?.ok ? res.json().catch(() => null) : null;
}

/** /admin/integracoes: the services the shared app runs on, set up on the server, and whether each answers now. */
export default function IntegrationsStatusSection() {
  const [services, setServices] = useState<IntegrationsStatusResult | null>(null);
  const [checking, setChecking] = useState(true);
  const [failed, setFailed] = useState(false);

  const show = useCallback((result: IntegrationsStatusResult | null) => {
    setServices(result);
    setFailed(!result);
    setChecking(false);
  }, []);

  useEffect(() => {
    let current = true;
    void load().then((result) => { if (current) show(result); });
    return () => { current = false; };
  }, [show]);

  const check = async () => {
    setChecking(true);
    setFailed(false);
    setServices(null);
    show(await load());
  };

  return (
    <>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
        <div style={{ minWidth: 0, maxWidth: "44rem" }}>
          <Link href="/admin" className="admin-text-button" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", paddingLeft: 0 }}><ArrowLeft size={15} aria-hidden /> Clientes</Link>
          <h1 style={pageTitle}>Integrações</h1>
          <p style={{ ...muted, margin: "0.25rem 0 0" }}>Os serviços de que os convites precisam. Configuram-se no servidor, e os clientes não veem esta página.</p>
        </div>
        <ThemeToggle />
      </header>

      {failed && <AuthAlert message="Não foi possível verificar os serviços. Tente novamente." />}

      {!failed && (
        <ul style={{ listStyle: "none", margin: 0, padding: "0.25rem 1rem", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))" }}>
          {SERVICES.map(({ key, label, use, Icon }, i) => (
            // Wraps on the narrowest phones, dropping the status below the label.
            <li key={key} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.35rem 1rem", padding: "0.85rem 0", borderTop: i ? "1px solid hsl(var(--border))" : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
                <Icon size={18} aria-hidden style={{ color: "hsl(var(--fg2))", flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 600 }}>{label}</p>
                  <p style={{ ...muted, margin: 0 }}>{use}</p>
                </div>
              </div>
              <Status status={services?.[key]} />
            </li>
          ))}
        </ul>
      )}

      <div>
        <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={check} disabled={checking}>
          <RefreshCw size={15} className={checking ? "spin" : ""} aria-hidden /> Verificar de novo
        </button>
      </div>
    </>
  );
}
