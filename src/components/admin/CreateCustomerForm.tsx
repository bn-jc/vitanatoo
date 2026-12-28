"use client";
import { AtSign, Check, Mail, Phone, User } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import { useAdminCustomerForm } from "@/hooks/admin/useAdminCustomerForm";
import { formatPhone } from "@/lib/admin-customers";
import CopyWelcomeButton from "./CopyWelcomeButton";
import { useUnsaved } from "./UnsavedGuard";
import { primaryButton } from "./admin-styles";

const problemStyle = { color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.35rem", fontWeight: 500 } as const;
const hintStyle = { color: "hsl(var(--fg2))", fontSize: "0.8rem", marginTop: "0.35rem" } as const;

/** /admin's "Criar cliente", opened from the top of the page. */
export default function CreateCustomerForm({ id, siteHost, siteUrl, focus, onCreated }: {
  id: string;
  siteHost: string;
  siteUrl: string;
  /** Start on the name: when it was opened by hand. */
  focus: boolean;
  onCreated: () => void;
}) {
  const form = useAdminCustomerForm({ onCreated });
  const { details, problems, created } = form;
  useUnsaved("create", Object.values(details).some((typed) => typed.trim()));

  return (
    <section id={id} className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "1.5rem" }} aria-label="Criar cliente">
      <p style={{ ...hintStyle, marginTop: 0, marginBottom: "1.25rem" }}>O cliente entra em {siteHost}/login com o número, por código de WhatsApp. Não recebe nada até lhe enviar a mensagem de entrega.</p>

      {created && (
        <div role="status" style={{ background: "hsl(var(--ok) / 0.1)", border: "1px solid hsl(var(--ok) / 0.35)", borderRadius: 12, padding: "1rem", marginBottom: "1.25rem", display: "grid", gap: "0.5rem" }}>
          <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}><Check size={16} /> Conta criada: {created.name || created.handle}</strong>
          <span style={{ fontSize: "0.9rem", wordBreak: "break-all" }}>Convites em <strong>{siteHost}/{created.handle}/…</strong></span>
          <span style={{ fontSize: "0.9rem" }}>Entra em <strong>{siteHost}/login</strong> com o número <strong>{formatPhone(created.phone)}</strong>.</span>
          <div><CopyWelcomeButton customer={created} siteUrl={siteUrl} /></div>
        </div>
      )}
      {form.error && <AuthAlert message={form.error} />}

      <form onSubmit={form.submit} noValidate style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
        <div className="field">
          <label className="label" htmlFor="admin-name">Nome</label>
          <div className="input-wrap"><User className="input-icon" size={17} />
            <input id="admin-name" className="input" autoFocus={focus} placeholder="Ex: Luísa Chambule" value={details.name} onChange={(e) => form.set("name", e.target.value)} />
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
          <button type="submit" className="btn btn-primary" style={primaryButton} disabled={form.loading || !details.name || !details.phone || !details.handle}>
            {form.loading ? "A criar…" : "Criar cliente"}
          </button>
        </div>
      </form>
    </section>
  );
}
