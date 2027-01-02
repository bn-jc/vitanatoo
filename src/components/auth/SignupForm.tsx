"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AtSign, Check, Mail, User } from "lucide-react";
import { authPath } from "@/lib/safe-next-path";
import { useSignup } from "@/hooks/auth/useSignup";
import type { SignupField } from "@/lib/signup";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl } from "@/lib/instance-mode";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { maybeForeignPhone } from "@/lib/signup-problems";
import { FREE_GUEST_LIMIT } from "@/lib/plans";
import AuthAlert from "./AuthAlert";
import AuthHelp from "./AuthHelp";
import AuthHeading from "./AuthHeading";
import AuthSubmitButton from "./AuthSubmitButton";
import OtpInput from "./OtpInput";
import PhoneField from "./PhoneField";
import ResendButton from "./ResendButton";

const problemStyle = { color: "hsl(var(--error))", fontSize: "0.875rem", marginTop: "0.35rem", fontWeight: 500 } as const;
const hintStyle = { color: "hsl(var(--fg2))", fontSize: "0.875rem", marginTop: "0.35rem" } as const;

const FIELD_IDS: Record<SignupField, string> = { name: "signup-name", phone: "auth-phone", email: "signup-email", handle: "signup-handle" };

/** Signing up on the shared app: name, phone, email and their link, then the WhatsApp code. */
export default function SignupForm({ onSignedUp, siteHost, next, plan, free = false, kept }: { onSignedUp: () => void; siteHost: string; next?: string | null; plan?: { name: string; price: string } | null; free?: boolean; /** The invitation they made first, which the account will keep. */ kept?: ReactNode }) {
  const s = useSignup({ onSignedUp });
  const { details, problems, step, loading } = s;
  const abroadHref = buildSalesContactUrl(useInstance().sales, "Olá! Quero criar conta no Vitana.rsvp, mas o meu número não é de Moçambique.");
  // The link name fills itself in from their name: it's only a field once they
  // want another, or this one can't be used.
  const [changingHandle, setChangingHandle] = useState(false);
  const askHandle = changingHandle || s.handleEdited || !!problems.handle;

  useEffect(() => {
    if (!s.goTo) return;
    const field = document.getElementById(FIELD_IDS[s.goTo.field]);
    field?.focus({ preventScroll: true });
    // To the middle: at the bottom it would be behind the button, which stays on the screen.
    field?.scrollIntoView?.({ block: "center" });
  }, [s.goTo]);

  const invalid = (field: SignupField) => (problems[field] ? { "aria-invalid": true, "aria-describedby": `${FIELD_IDS[field]}-problem` } : {});

  if (step === "code") {
    return (
      <>
        <AuthHeading plain={!!kept} title="Confirme o número" titleSize="2rem" subtitle={`Enviámos um código de 6 dígitos para o WhatsApp do ${details.phone}.`} />
        {s.error && <AuthAlert message={s.error} />}
        <form onSubmit={s.verify} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <OtpInput autoFocus value={s.code} onChange={s.setCode} disabled={loading} />
          <AuthSubmitButton loading={loading} disabled={s.code.length !== 6}>
            <span>Criar conta</span>
          </AuthSubmitButton>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="button" onClick={() => { s.back(); setTimeout(() => document.getElementById(FIELD_IDS.phone)?.focus()); }} style={{ display: "inline-flex", minHeight: 44, alignItems: "center", gap: "0.3rem", fontSize: "0.875rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "none", border: "none", cursor: "pointer" }}>
              <ArrowLeft size={14} /> Corrigir dados
            </button>
            <ResendButton onResend={s.resend} initialWait={s.resendWait} />
          </div>
          <AuthHelp placement="signup" message="Olá! Estou a criar conta no Vitana.rsvp e preciso de ajuda com o código do WhatsApp." />
        </form>
      </>
    );
  }

  return (
    <>
      <AuthHeading plain={!!kept} title={kept ? "Guarde o convite" : "Criar conta"} titleSize="2rem" subtitle={kept ? <>Mais uma palavra-passe para esquecer? <strong style={{ color: "hsl(var(--fg))" }}>Nenhuma.</strong> Entra com um código por WhatsApp.</> : <>{free && !plan && <><strong style={{ color: "hsl(var(--fg))" }}>Grátis até {FREE_GUEST_LIMIT} pessoas.</strong>{" "}</>}Sem palavra-passe: entra com um código por WhatsApp.</>} />
      {kept}
      {plan && !kept && (
        <p style={{ margin: "-0.75rem 0 1.5rem", padding: "0.85rem 1rem", borderRadius: "0.9rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--bg2))", fontSize: "0.92rem", lineHeight: 1.5, textWrap: "pretty" }}>
          <strong>Plano {plan.name}, {plan.price}.</strong> Crie primeiro o convite, sem pagar nada. Ativamos o plano quando recebermos o pagamento.
        </p>
      )}
      {s.error && <AuthAlert message={s.error} />}
      <form onSubmit={s.sendCode} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }} noValidate>
        <div className="field">
          <label className="label" htmlFor="signup-name">Nome</label>
          <div className="input-wrap"><User className="input-icon" size={17} />
            <input id="signup-name" {...invalid("name")} className="input" autoComplete="name" placeholder="Ex: Ana Machava" value={details.name} onChange={(e) => s.set("name", e.target.value)} />
          </div>
          {problems.name && <div id="signup-name-problem" style={problemStyle}>{problems.name}</div>}
        </div>

        <div>
          <PhoneField value={details.phone} onChange={(v) => s.set("phone", v)} problemId={problems.phone ? "auth-phone-problem" : undefined} />
          {problems.phone && (
            <div id="auth-phone-problem" style={problemStyle}>
              {problems.phone}{" "}
              {/já tem conta/.test(problems.phone) && <Link href={authPath("/login", next)} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Entrar</Link>}
              {abroadHref && maybeForeignPhone(details.phone) && <>O seu é de outro país? <SalesContactLink href={abroadHref} placement="signup" style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Fale connosco</SalesContactLink></>}
            </div>
          )}
          {!problems.phone && <div style={hintStyle}>O código chega ao WhatsApp deste número.</div>}
        </div>

        <div className="field">
          <label className="label" htmlFor="signup-email">E-mail</label>
          <div className="input-wrap"><Mail className="input-icon" size={17} />
            <input id="signup-email" {...invalid("email")} className="input" type="email" autoComplete="email" placeholder="nome@exemplo.com" value={details.email} onChange={(e) => s.set("email", e.target.value)} />
          </div>
          {problems.email ? <div id="signup-email-problem" style={problemStyle}>{problems.email}</div> : <div style={hintStyle}>Para os avisos sobre a conta e o convite.</div>}
        </div>

        {!askHandle && details.handle && (
          <p style={{ ...hintStyle, margin: 0 }}>
            <span>Os convites ficam em <strong style={{ color: "hsl(var(--fg))", overflowWrap: "anywhere" }}>{siteHost}/{details.handle}/…</strong></span>{" "}
            <button type="button" aria-label="Mudar o nome no link" onClick={() => setChangingHandle(true)} style={{ padding: "0.75rem 0.5rem", margin: "-0.75rem -0.25rem", background: "none", border: "none", cursor: "pointer", font: "inherit", fontWeight: 700, color: "hsl(var(--p))", textDecoration: "underline", textUnderlineOffset: "3px" }}>Mudar</button>
          </p>
        )}
        {askHandle && <div className="field">
          <label className="label" htmlFor="signup-handle">Nome no link dos convites</label>
          <div className="input-wrap"><AtSign className="input-icon" size={17} />
            <input id="signup-handle" {...invalid("handle")} autoFocus={changingHandle} className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="ana" value={details.handle} onChange={(e) => s.set("handle", e.target.value)} />
          </div>
          <div style={hintStyle}>Os convites ficam em <strong style={{ color: "hsl(var(--fg))", wordBreak: "break-all" }}>{siteHost}/{details.handle || "ana"}/…</strong></div>
          {problems.handle && <div id="signup-handle-problem" style={problemStyle}>{problems.handle}</div>}
          {!problems.handle && s.handleFree && <div style={{ ...hintStyle, color: "hsl(var(--ok))", display: "flex", alignItems: "center", gap: "0.3rem" }}><Check size={14} /> Disponível</div>}
          {problems.handle && s.suggestions.length > 0 && (
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
              {s.suggestions.map((h) => (
                <button key={h} type="button" className="btn btn-ghost" style={{ padding: "0.35rem 0.8rem", fontSize: "0.82rem" }} onClick={() => s.pickHandle(h)}>{h}</button>
              ))}
            </div>
          )}
        </div>}

        {/* On the screen however long the form is, as in the two steps before it. */}
        <div className="onb-actions">
          <AuthSubmitButton loading={loading}>
            <span>Receber código</span><ArrowRight size={17} />
          </AuthSubmitButton>
        </div>
        <p style={{ ...hintStyle, margin: 0, textAlign: "center" }}>
          Ao criar a conta, aceita os <Link href="/terms" target="_blank" style={{ display: "inline-block", padding: "0.75rem 0.25rem", margin: "-0.75rem -0.25rem", color: "hsl(var(--p))", fontWeight: 700 }}>Termos e Condições</Link>.
        </p>
        <p style={{ margin: 0, textAlign: "center", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
          Já tem conta? <Link href={authPath("/login", next)} style={{ display: "inline-block", padding: "0.75rem 0.25rem", color: "hsl(var(--p))", fontWeight: 700 }}>Entrar</Link>
        </p>
        <AuthHelp placement="signup" message="Olá! Preciso de ajuda para criar a minha conta no Vitana.rsvp." />
      </form>
    </>
  );
}
