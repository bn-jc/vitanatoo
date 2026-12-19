"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, Check, Copy, LogOut, Mail, Phone, User, UserPlus } from "lucide-react";
import LoginCodeButton from "./LoginCodeButton";
import AuthAlert from "@/components/auth/AuthAlert";
import { useAdminCustomerForm } from "@/hooks/admin/useAdminCustomerForm";

export interface AdminCustomer {
  id: string;
  handle: string | null;
  name: string | null;
  phone: string;
  email: string | null;
  createdAt: string;
  invitations: number;
}

const problemStyle = { color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.35rem", fontWeight: 500 } as const;
const hintStyle = { color: "hsl(var(--fg2))", fontSize: "0.8rem", marginTop: "0.35rem" } as const;

async function fetchCustomers(): Promise<{ customers: AdminCustomer[]; error?: string; signedOut?: boolean }> {
  const res = await fetch("/api/admin/customers", { cache: "no-store" }).catch(() => null);
  if (!res) return { customers: [], error: "Ocorreu um erro de rede." };
  if (res.status === 401) return { customers: [], signedOut: true };
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { customers: [], error: data.error ?? "Erro ao carregar os clientes." };
  return { customers: data.customers };
}

function formatPhone(phone: string): string {
  return /^\d{9}$/.test(phone) ? `${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5)}` : phone;
}

/** /admin signed in: create a customer, and the list of customers. */
export default function AdminConsole({ siteHost, siteUrl }: { siteHost: string; siteUrl: string }) {
  const router = useRouter();
  const [customers, setCustomers] = useState<AdminCustomer[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  // Bumped to load the list again (after creating a customer).
  const [listVersion, setListVersion] = useState(0);

  useEffect(() => {
    let current = true;
    fetchCustomers().then((result) => {
      if (!current) return;
      if (result.signedOut) router.refresh();
      else if (result.error) setListError(result.error);
      else setCustomers(result.customers);
    });
    return () => { current = false; };
  }, [listVersion, router]);

  const form = useAdminCustomerForm({ onCreated: () => setListVersion((v) => v + 1) });
  const { details, problems, created } = form;

  const signOut = async () => {
    // Both ways in: the admin session and, for an admin account, its login.
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.refresh();
  };

  return (
    <main style={{ width: "100%", maxWidth: 960, margin: "0 auto", padding: "2rem 1rem 4rem", position: "relative", zIndex: 1, display: "grid", gap: "1.5rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.9rem", fontWeight: 700, margin: 0 }}>Administração</h1>
          <p style={{ margin: "0.25rem 0 0", color: "hsl(var(--fg2))", fontSize: "0.9rem" }}>Clientes de {siteHost}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={signOut} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
          <LogOut size={16} /> Sair
        </button>
      </header>

      <section className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "1.5rem" }} aria-labelledby="admin-create">
        <h2 id="admin-create" style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: "0 0 0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <UserPlus size={18} /> Criar cliente
        </h2>
        <p style={{ ...hintStyle, marginTop: 0, marginBottom: "1.25rem" }}>O cliente entra em {siteHost}/login com o número, por código de WhatsApp. Sem palavra-passe.</p>

        {created && (
          <div role="status" style={{ background: "hsl(var(--ok) / 0.1)", border: "1px solid hsl(var(--ok) / 0.35)", borderRadius: 12, padding: "1rem", marginBottom: "1.25rem", display: "grid", gap: "0.5rem" }}>
            <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}><Check size={16} /> Conta criada: {created.name || created.handle}</strong>
            <span style={{ fontSize: "0.9rem", wordBreak: "break-all" }}>Convites em <strong>{siteHost}/{created.handle}/…</strong></span>
            <span style={{ fontSize: "0.9rem" }}>Entra em <strong>{siteHost}/login</strong> com o número <strong>{formatPhone(created.phone)}</strong>.</span>
            <button type="button" className="btn btn-ghost" style={{ justifySelf: "start", padding: "0.4rem 0.9rem", fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }} onClick={() => form.copyWelcome(siteUrl)}>
              <Copy size={14} /> {form.copied ? "Copiado" : "Copiar mensagem para o cliente"}
            </button>
          </div>
        )}
        {form.error && <AuthAlert message={form.error} />}

        <form onSubmit={form.submit} noValidate style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          <div className="field">
            <label className="label" htmlFor="admin-name">Nome</label>
            <div className="input-wrap"><User className="input-icon" size={17} />
              <input id="admin-name" className="input" placeholder="Ex: Luísa Chambule" value={details.name} onChange={(e) => form.set("name", e.target.value)} />
            </div>
            {problems.name && <div style={problemStyle}>{problems.name}</div>}
          </div>
          <div className="field">
            <label className="label" htmlFor="admin-phone">Telemóvel</label>
            <div className="input-wrap"><Phone className="input-icon" size={17} />
              <input id="admin-phone" type="tel" className="input" placeholder="84 000 0000" value={details.phone} onChange={(e) => form.set("phone", e.target.value)} />
            </div>
            {problems.phone && <div style={problemStyle}>{problems.phone}</div>}
          </div>
          <div className="field">
            <label className="label" htmlFor="admin-email">E-mail (opcional)</label>
            <div className="input-wrap"><Mail className="input-icon" size={17} />
              <input id="admin-email" type="email" className="input" placeholder="nome@exemplo.com" value={details.email} onChange={(e) => form.set("email", e.target.value)} />
            </div>
            {problems.email && <div style={problemStyle}>{problems.email}</div>}
          </div>
          <div className="field">
            <label className="label" htmlFor="admin-handle">Endereço</label>
            <div className="input-wrap"><AtSign className="input-icon" size={17} />
              <input id="admin-handle" className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="luisa" value={details.handle} onChange={(e) => form.set("handle", e.target.value)} />
            </div>
            <div style={{ ...hintStyle, wordBreak: "break-all" }}>{siteHost}/<strong>{details.handle || "…"}</strong>/…</div>
            {problems.handle && <div style={problemStyle}>{problems.handle}</div>}
            {!problems.handle && form.handleFree && <div style={{ ...hintStyle, color: "hsl(var(--ok))", display: "flex", alignItems: "center", gap: "0.3rem" }}><Check size={14} /> Disponível</div>}
            {problems.handle && form.suggestions.length > 0 && (
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                {form.suggestions.map((h) => (
                  <button key={h} type="button" className="btn btn-ghost" style={{ padding: "0.3rem 0.75rem", fontSize: "0.8rem" }} onClick={() => form.pickHandle(h)}>{h}</button>
                ))}
              </div>
            )}
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <button type="submit" className="btn btn-primary" style={{ color: "white" }} disabled={form.loading || !details.name || !details.phone || !details.handle}>
              {form.loading ? "A criar…" : "Criar cliente"}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="admin-list" style={{ display: "grid", gap: "0.75rem" }}>
        <h2 id="admin-list" style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: 0 }}>
          Clientes {customers ? `(${customers.length})` : ""}
        </h2>
        {listError && <AuthAlert message={listError} />}
        {customers === null && !listError && <p style={hintStyle}>A carregar…</p>}
        {customers?.length === 0 && <p style={hintStyle}>Ainda não há clientes.</p>}
        {customers?.map((c) => (
          <article key={c.id} className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "1rem 1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{c.name || "Sem nome"}</div>
              <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", wordBreak: "break-all" }}>
                {c.handle ? `${siteHost}/${c.handle}` : "Sem endereço"} · {formatPhone(c.phone)}{c.email ? ` · ${c.email}` : ""}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
              <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", textAlign: "right" }}>
                {c.invitations} {c.invitations === 1 ? "convite" : "convites"}<br />
                desde {new Date(c.createdAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" })}
              </div>
              <LoginCodeButton customerId={c.id} customerName={c.name} siteUrl={siteUrl} />
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
