"use client";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { usePasswordReset, RESET_STEPS } from "@/hooks/auth/usePasswordReset";
import AuthAlert from "./AuthAlert";
import AuthHeading from "./AuthHeading";
import AuthSubmitButton from "./AuthSubmitButton";
import OtpInput from "./OtpInput";
import PhoneField from "./PhoneField";
import ResendButton from "./ResendButton";

/** The three-step password reset: phone number, emailed code, new password. */
export default function ResetPasswordForm({
  phone,
  setPhone,
  onSignedIn,
  onBack,
}: {
  phone: string;
  setPhone: (phone: string) => void;
  onSignedIn: () => void;
  /** Back to logging in. */
  onBack: () => void;
}) {
  const reset = usePasswordReset({ phone, onSignedIn });
  const { step, loading } = reset;

  return (
    <>
      <AuthHeading
        title="Redefinir Palavra-passe"
        titleSize="1.85rem"
        subtitle={<>
          {step === "phone" && "Introduza o seu telemóvel para receber o código de redefinição por e-mail."}
          {step === "otp" && `Introduza o código enviado para ${reset.maskedEmail || "o seu e-mail"}.`}
          {step === "password" && "Introduza a sua nova palavra-passe de acesso."}
        </>}
      />

      {/* Step progress dots */}
      <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginBottom: "2rem" }}>
        {RESET_STEPS.map((s) => (
          <div
            key={s}
            style={{
              width: step === s ? "1.5rem" : "0.5rem",
              height: "0.5rem",
              borderRadius: "999px",
              background: step === s || (s === "phone" && step !== "phone") || (s === "otp" && step === "password")
                ? "hsl(var(--p))"
                : "hsl(var(--border))",
              transition: "width 0.3s, background 0.3s",
            }}
          />
        ))}
      </div>

      {reset.error && <AuthAlert message={reset.error} />}

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {step === "phone" && (
          <form onSubmit={reset.sendCode} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <PhoneField value={phone} onChange={setPhone} />
            <AuthSubmitButton loading={loading}>
              <span>Enviar Código</span><ArrowRight size={17} />
            </AuthSubmitButton>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={reset.verifyCode} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <OtpInput value={reset.otp} onChange={reset.setOtp} disabled={loading} />
            <AuthSubmitButton loading={loading} disabled={reset.otp.length !== 6}>
              <span>Confirmar Código</span>
            </AuthSubmitButton>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                type="button"
                onClick={reset.changeNumber}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.875rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "none", border: "none", cursor: "pointer" }}
              >
                <ArrowLeft size={14} /> Alterar número
              </button>
              <ResendButton onResend={reset.resend} initialWait={reset.initialWait} />
            </div>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={reset.confirm} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div className="field">
              <label className="label" htmlFor="auth-new-password">Nova Palavra-passe</label>
              <div className="input-wrap">
                <Lock className="input-icon" size={17} />
                <input
                  id="auth-new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Mínimo 6 caracteres"
                  className="input"
                  value={reset.newPassword}
                  onChange={e => reset.setNewPassword(e.target.value)}
                />
              </div>
            </div>
            <AuthSubmitButton loading={loading}>
              <span>Redefinir e Entrar</span>
            </AuthSubmitButton>
          </form>
        )}

        {step === "phone" && (
          <button
            type="button"
            onClick={onBack}
            style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem",
              fontSize: "0.88rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "none", border: "none", cursor: "pointer",
              marginTop: "0.5rem"
            }}
          >
            <ArrowLeft size={15} /> Voltar ao Login
          </button>
        )}
      </div>
    </>
  );
}
