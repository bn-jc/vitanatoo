"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { authPath } from "@/lib/safe-next-path";
import KeptInvitation from "@/components/onboarding/KeptInvitation";
import { SAVE_READY_PATH } from "@/lib/ready-invitation";
import { useCodeSignIn } from "@/hooks/auth/useCodeSignIn";
import AuthAlert from "./AuthAlert";
import AuthHelp from "./AuthHelp";
import AuthHeading from "./AuthHeading";
import AuthSubmitButton from "./AuthSubmitButton";
import OtpInput from "./OtpInput";
import PhoneField from "./PhoneField";
import ResendButton from "./ResendButton";

/** Logging in on the shared app: phone, then the code sent to its WhatsApp. No password. */
export default function CodeSignInForm({
  phone,
  setPhone,
  onSignedIn,
  next,
}: {
  phone: string;
  setPhone: (phone: string) => void;
  onSignedIn: () => void;
  /** Kept when they go and create an account instead. */
  next?: string | null;
}) {
  const flow = useCodeSignIn({ phone, onSignedIn });
  const { step, loading } = flow;
  // The last step of an invitation made before logging in: it goes into this account.
  const saving = next === SAVE_READY_PATH;

  return (
    <>
      <AuthHeading
        plain={saving}
        title={saving ? "Entre para guardar o convite" : "Entrar"}
        titleSize="2rem"
        subtitle={step === "phone"
          ? "Escreva o seu número. Enviamos-lhe um código por WhatsApp."
          : "Escreva o código de 6 dígitos que recebeu no WhatsApp."}
      />

      {saving && step === "phone" && <KeptInvitation />}
      {flow.error && <AuthAlert message={flow.error} />}
      {step === "code" && flow.info && !flow.error && <AuthAlert type="info" message={flow.info} />}

      {step === "phone" ? (
        <form onSubmit={flow.sendCode} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <PhoneField value={phone} onChange={setPhone} />
          <AuthSubmitButton loading={loading}>
            <span>Receber código</span><ArrowRight size={17} />
          </AuthSubmitButton>
          <p style={{ margin: 0, textAlign: "center", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
            Ainda não tem conta? <Link href={authPath("/criar-conta", next)} style={{ display: "inline-block", padding: "0.75rem 0.25rem", color: "hsl(var(--p))", fontWeight: 700 }}>Criar conta</Link>
          </p>
          <AuthHelp placement="login" message="Olá! Preciso de ajuda para entrar na minha conta no Vitana.rsvp." />
        </form>
      ) : (
        <form onSubmit={flow.verify} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <OtpInput autoFocus value={flow.code} onChange={flow.setCode} disabled={loading} />
          <AuthSubmitButton loading={loading} disabled={flow.code.length !== 6}>
            <span>Entrar</span>
          </AuthSubmitButton>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={flow.changeNumber}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.875rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "none", border: "none", cursor: "pointer" }}
            >
              <ArrowLeft size={14} /> Alterar número
            </button>
            <ResendButton onResend={flow.resend} />
          </div>
          <AuthHelp placement="login" message="Olá! Estou a entrar no Vitana.rsvp e preciso de ajuda com o código do WhatsApp." />
        </form>
      )}
    </>
  );
}
