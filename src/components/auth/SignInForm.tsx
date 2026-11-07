"use client";
import { ArrowRight, Lock } from "lucide-react";
import { useSignIn } from "@/hooks/auth/useSignIn";
import AuthAlert from "./AuthAlert";
import AuthHeading from "./AuthHeading";
import AuthSubmitButton from "./AuthSubmitButton";
import PhoneField from "./PhoneField";

/** Logging in with phone + password, with the way into a password reset. */
export default function SignInForm({
  phone,
  setPhone,
  onSignedIn,
  onForgotPassword,
}: {
  phone: string;
  setPhone: (phone: string) => void;
  onSignedIn: () => void;
  onForgotPassword: () => void;
}) {
  const { password, setPassword, loading, error, submit } = useSignIn({ phone, onSignedIn });

  return (
    <>
      <AuthHeading
        title="Bem-vindo de volta"
        titleSize="2rem"
        subtitle="Inicie sessão com o seu telemóvel e palavra-passe."
      />

      {error && <AuthAlert message={error} />}

      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <PhoneField value={phone} onChange={setPhone} />

        <div className="field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label className="label" htmlFor="auth-password">Palavra-passe</label>
            <button
              type="button"
              onClick={onForgotPassword}
              style={{ background: "none", border: "none", color: "hsl(var(--p))", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
            >
              Esqueceu-se?
            </button>
          </div>
          <div className="input-wrap">
            <Lock className="input-icon" size={17} />
            <input
              id="auth-password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Introduza a sua senha"
              className="input"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
        </div>

        <AuthSubmitButton loading={loading} style={{ marginTop: "0.25rem" }}>
          <span>Entrar</span><ArrowRight size={17} />
        </AuthSubmitButton>
      </form>
    </>
  );
}
