"use client";
import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Heart, Phone, ArrowRight, Loader2, User as UserIcon,
  AlertCircle, ArrowLeft, MessageSquare, RotateCcw, CheckCircle2,
  Lock, Key,
} from "lucide-react";
import { authenticate, signup, sendResetOtp, resetPassword, verifySignupOtp } from "@/lib/users";

// ---------------------------------------------------------------------------
// OTP digit input — 6 individual boxes with auto-advance and paste support
// ---------------------------------------------------------------------------
function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const digits = value.padEnd(6, "").split("").slice(0, 6);

  const update = (index: number, char: string) => {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join("").replace(/\D/g, "").slice(0, 6));
    if (char && index < 5) refs.current[index + 1]?.focus();
  };

  const handleKey = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        update(index, "");
      } else if (index > 0) {
        refs.current[index - 1]?.focus();
        update(index - 1, "");
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(pasted);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          disabled={disabled}
          value={digits[i] || ""}
          onChange={e => update(i, e.target.value.replace(/\D/g, "").slice(-1))}
          onKeyDown={e => handleKey(i, e)}
          onPaste={handlePaste}
          onFocus={e => e.target.select()}
          style={{
            width: "3rem",
            height: "3.5rem",
            textAlign: "center",
            fontSize: "1.5rem",
            fontWeight: 700,
            fontFamily: "monospace",
            border: `2px solid ${digits[i] ? "hsl(var(--p))" : "hsl(var(--border))"}`,
            borderRadius: "10px",
            background: digits[i] ? "hsl(var(--p) / 0.07)" : "hsl(var(--card))",
            color: "hsl(var(--fg))",
            outline: "none",
            transition: "border-color 0.15s, background 0.15s",
            cursor: disabled ? "not-allowed" : "text",
          }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Resend countdown button
// ---------------------------------------------------------------------------
function ResendButton({
  onResend,
  initialWait = 60,
}: {
  onResend: () => Promise<number | null>;
  initialWait?: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialWait);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    timerRef.current = setInterval(() => setSecondsLeft(s => Math.max(0, s - 1)), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [secondsLeft]);

  const handleResend = async () => {
    setLoading(true);
    const wait = await onResend();
    setLoading(false);
    setSecondsLeft(wait ?? 60);
  };

  const canResend = secondsLeft <= 0 && !loading;

  return (
    <button
      type="button"
      onClick={handleResend}
      disabled={!canResend}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        color: canResend ? "hsl(var(--p))" : "hsl(var(--fg2))",
        background: "none",
        border: "none",
        cursor: canResend ? "pointer" : "not-allowed",
        padding: "0.25rem 0",
        transition: "color 0.2s",
      }}
    >
      {loading
        ? <Loader2 size={14} className="spin" />
        : <RotateCcw size={14} />}
      {secondsLeft > 0 ? `Reenviar em ${secondsLeft}s` : "Reenviar código"}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Error / info alert
// ---------------------------------------------------------------------------
function Alert({
  message,
  type = "error",
}: {
  message: string;
  type?: "error" | "info";
}) {
  return (
    <div
      style={{
        background: type === "error" ? "rgba(248,113,113,0.08)" : "rgba(99,102,241,0.08)",
        color: type === "error" ? "#F87171" : "hsl(var(--p))",
        padding: "1rem 1.25rem",
        borderRadius: "12px",
        marginBottom: "1.5rem",
        display: "flex",
        alignItems: "flex-start",
        gap: "0.75rem",
        fontSize: "0.9rem",
        border: `1px solid ${type === "error" ? "rgba(248,113,113,0.25)" : "hsl(var(--p) / 0.25)"}`,
        fontWeight: 500,
        lineHeight: 1.45,
      }}
    >
      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
      <span>{message}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main form
// ---------------------------------------------------------------------------
type Mode = "login" | "signup" | "reset";
type ResetStep = "phone" | "otp" | "password";
type SignupStep = "form" | "otp";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "signup" ? "signup" : "login"
  );
  const [resetStep, setResetStep] = useState<ResetStep>("phone");
  const [signupStep, setSignupStep] = useState<SignupStep>("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFoundPhone, setNotFoundPhone] = useState<string | null>(null);

  // Input fields
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [initialWait, setInitialWait] = useState(60);

  // -------------------------------------------------------------------------
  // Submissions
  // -------------------------------------------------------------------------
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotFoundPhone(null);

    try {
      const res = await authenticate(phone, password);
      if (res.notFound) {
        setNotFoundPhone(phone);
        setLoading(false);
        return;
      }
      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }
      if (res.user) {
        const { role } = res.user;
        if (role === "ADMIN" || role === "ACCOUNTING") {
          router.push("/dashboard/admin");
        } else {
          router.push("/dashboard");
        }
      }
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signup({ phone, name, password });
      if (res.error) {
        setError(res.error);
        if (res.waitSeconds) setInitialWait(res.waitSeconds);
        setLoading(false);
        return;
      }
      if (res.pendingVerification) {
        setSignupStep("otp");
      }
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const handleSignupVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Introduza os 6 dígitos do código.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await verifySignupOtp({ phone, name, password, code: otp });
      if (res.error) {
        setError(res.error);
        if (res.lockedMinutes) {
          setSignupStep("form");
          setOtp("");
        }
        setLoading(false);
        return;
      }
      if (res.user) {
        router.push("/onboarding");
      }
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const handleResendSignupCode = async (): Promise<number | null> => {
    setError(null);
    const res = await signup({ phone, name, password });
    if (res.waitSeconds) return res.waitSeconds;
    if (res.error) setError(res.error);
    return null;
  };

  const handleResetSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await sendResetOtp(phone);
      if (res.error) {
        setError(res.error);
        if (res.waitSeconds) setInitialWait(res.waitSeconds);
        setLoading(false);
        return;
      }
      setResetStep("otp");
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const handleResetVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Introduza os 6 dígitos do código.");
      return;
    }
    setError(null);
    setResetStep("password");
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.trim().length < 6) {
      setError("A nova palavra-passe deve ter pelo menos 6 caracteres.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await resetPassword(phone, otp, newPassword);
      if (res.error) {
        setError(res.error);
        if (res.lockedMinutes) {
          setResetStep("phone");
          setOtp("");
        }
        setLoading(false);
        return;
      }
      if (res.user) {
        const { role } = res.user;
        if (role === "ADMIN" || role === "ACCOUNTING") {
          router.push("/dashboard/admin");
        } else {
          router.push("/dashboard");
        }
      }
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const handleResendResetCode = async (): Promise<number | null> => {
    setError(null);
    const res = await sendResetOtp(phone);
    if (res.waitSeconds) return res.waitSeconds;
    if (res.error) setError(res.error);
    return null;
  };

  // Helper switch modes
  const switchMode = (next: Mode, prefillPhone?: string) => {
    setMode(next);
    setResetStep("phone");
    setSignupStep("form");
    setError(null);
    setNotFoundPhone(null);
    setOtp("");
    setPassword("");
    setNewPassword("");
    if (prefillPhone) setPhone(prefillPhone);
  };

  const maskedPhone = phone.length > 5 
    ? `+258 ${phone.replace(/\D/g, "").slice(0, 2)} *** ${phone.replace(/\D/g, "").slice(-3)}`
    : "";

  return (
    <div className="auth-card anim-up glow" style={{ maxWidth: 480 }}>
      {/* Logo */}
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.25rem" }}>
          <div className="brand-icon" style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1.1rem" }}>
            <Heart fill="white" color="white" size={24} />
          </div>
        </div>
        {mode === "login" && (
          <>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Bem-vindo de volta
            </h1>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
              Inicie sessão com o seu telemóvel e palavra-passe.
            </p>
          </>
        )}
        {mode === "signup" && (
          <>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Criar Conta
            </h1>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
              {signupStep === "form" ? "Registe-se para começar a criar o seu convite." : `Introduza o código enviado para ${maskedPhone}.`}
            </p>
          </>
        )}
        {mode === "reset" && (
          <>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.85rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Redefinir Palavra-passe
            </h1>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
              {resetStep === "phone" && "Introduza o seu telemóvel para receber o código de redefinição."}
              {resetStep === "otp" && `Introduza o código enviado para ${maskedPhone}.`}
              {resetStep === "password" && "Introduza a sua nova palavra-passe de acesso."}
            </p>
          </>
        )}
      </div>

      {/* Step progress dots (only during password reset flow) */}
      {mode === "reset" && (
        <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginBottom: "2rem" }}>
          {(["phone", "otp", "password"] as ResetStep[]).map((s) => (
            <div
              key={s}
              style={{
                width: resetStep === s ? "1.5rem" : "0.5rem",
                height: "0.5rem",
                borderRadius: "999px",
                background: resetStep === s || (s === "phone" && resetStep !== "phone") || (s === "otp" && resetStep === "password")
                  ? "hsl(var(--p))"
                  : "hsl(var(--border))",
                transition: "width 0.3s, background 0.3s",
              }}
            />
          ))}
        </div>
      )}

      {/* Error */}
      {error && <Alert message={error} />}

      {/* Not-found offer */}
      {notFoundPhone && (
        <div
          style={{
            background: "hsl(var(--p) / 0.07)",
            border: "1px solid hsl(var(--p) / 0.2)",
            borderRadius: "14px",
            padding: "1.25rem",
            marginBottom: "1.5rem",
          }}
        >
          <p style={{ fontSize: "0.9rem", color: "hsl(var(--fg))", marginBottom: "1rem", lineHeight: 1.5 }}>
            O número <strong>+258 {notFoundPhone.replace(/\D/g, "")}</strong> não está registado.
            Deseja criar uma conta?
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => switchMode("signup", notFoundPhone)}
            style={{ width: "100%", color: "white", fontSize: "0.95rem" }}
          >
            <CheckCircle2 size={17} /> Criar conta com este número
          </button>
        </div>
      )}

      {/* Login Form */}
      {mode === "login" && !notFoundPhone && (
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div className="field">
            <label className="label">Telemóvel</label>
            <div className="input-wrap">
              <Phone className="input-icon" size={17} />
              <input
                type="tel"
                required
                placeholder="84 000 0000"
                className="input"
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label className="label">Palavra-passe</label>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                style={{ background: "none", border: "none", color: "hsl(var(--p))", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
              >
                Esqueceu-se?
              </button>
            </div>
            <div className="input-wrap">
              <Lock className="input-icon" size={17} />
              <input
                type="password"
                required
                placeholder="Introduza a sua senha"
                className="input"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ marginTop: "0.25rem", fontSize: "1rem", color: "white" }}
            disabled={loading}
          >
            {loading ? <Loader2 size={20} className="spin" /> : <><span>Entrar</span><ArrowRight size={17} /></>}
          </button>
        </form>
      )}

      {/* Signup Form */}
      {mode === "signup" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {signupStep === "form" && (
            <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Nome Completo</label>
                <div className="input-wrap">
                  <UserIcon className="input-icon" size={17} />
                  <input
                    type="text"
                    required
                    placeholder="Ex: Maria João"
                    className="input"
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label className="label">Telemóvel</label>
                <div className="input-wrap">
                  <Phone className="input-icon" size={17} />
                  <input
                    type="tel"
                    required
                    placeholder="84 000 0000"
                    className="input"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label className="label">Palavra-passe</label>
                <div className="input-wrap">
                  <Lock className="input-icon" size={17} />
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 6 caracteres"
                    className="input"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ marginTop: "0.25rem", fontSize: "1rem", color: "white" }}
                disabled={loading}
              >
                {loading ? <Loader2 size={20} className="spin" /> : <><span>Criar Conta</span><ArrowRight size={17} /></>}
              </button>

              <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", textAlign: "center", lineHeight: 1.4 }}>
                Ao criar conta, aceita os nossos{" "}
                <Link href="/terms" style={{ color: "hsl(var(--p))", textDecoration: "underline", fontWeight: 600 }}>
                  Termos e Condições
                </Link>.
              </p>
            </form>
          )}

          {signupStep === "otp" && (
            <form onSubmit={handleSignupVerify} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <OtpInput value={otp} onChange={setOtp} disabled={loading} />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ fontSize: "1rem", color: "white" }}
                disabled={loading || otp.length !== 6}
              >
                {loading ? <Loader2 size={20} className="spin" /> : <><span>Confirmar Código</span></>}
              </button>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => { setSignupStep("form"); setError(null); setOtp(""); }}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.875rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "none", border: "none", cursor: "pointer" }}
                >
                  <ArrowLeft size={14} /> Alterar número
                </button>
                <ResendButton onResend={handleResendSignupCode} initialWait={initialWait} />
              </div>
            </form>
          )}
        </div>
      )}

      {/* Password Reset Flows */}
      {mode === "reset" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {resetStep === "phone" && (
            <form onSubmit={handleResetSend} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Telemóvel</label>
                <div className="input-wrap">
                  <Phone className="input-icon" size={17} />
                  <input
                    type="tel"
                    required
                    placeholder="84 000 0000"
                    className="input"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ fontSize: "1rem", color: "white" }}
                disabled={loading}
              >
                {loading ? <Loader2 size={20} className="spin" /> : <><span>Enviar Código</span><ArrowRight size={17} /></>}
              </button>
            </form>
          )}

          {resetStep === "otp" && (
            <form onSubmit={handleResetVerify} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <OtpInput value={otp} onChange={setOtp} disabled={loading} />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ fontSize: "1rem", color: "white" }}
                disabled={loading || otp.length !== 6}
              >
                {loading ? <Loader2 size={20} className="spin" /> : <><span>Confirmar Código</span></>}
              </button>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => { setResetStep("phone"); setError(null); setOtp(""); }}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.875rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "none", border: "none", cursor: "pointer" }}
                >
                  <ArrowLeft size={14} /> Alterar número
                </button>
                <ResendButton onResend={handleResendResetCode} initialWait={initialWait} />
              </div>
            </form>
          )}

          {resetStep === "password" && (
            <form onSubmit={handleResetConfirm} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Nova Palavra-passe</label>
                <div className="input-wrap">
                  <Lock className="input-icon" size={17} />
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 6 caracteres"
                    className="input"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ fontSize: "1rem", color: "white" }}
                disabled={loading}
              >
                {loading ? <Loader2 size={20} className="spin" /> : <><span>Redefinir e Entrar</span></>}
              </button>
            </form>
          )}

          {resetStep === "phone" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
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
      )}

      {/* Mode toggle */}
      {mode !== "reset" && !notFoundPhone && (
        <p style={{ textAlign: "center", marginTop: "2rem", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
          {mode === "login" ? "Ainda não tem conta?" : "Já tem uma conta?"}{" "}
          <button
            type="button"
            onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            style={{
              color: "hsl(var(--p))",
              fontWeight: 700,
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.9rem",
              padding: "0.5rem 0.25rem",
            }}
          >
            {mode === "login" ? "Criar conta" : "Fazer login"}
          </button>
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
export default function LoginPage() {
  return (
    <div className="auth-page" style={{ position: "relative" }}>
      <div className="mesh-bg" />

      <div style={{ position: "absolute", top: "1.5rem", left: "1.5rem", zIndex: 10 }}>
        <Link
          href="/"
          style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            textDecoration: "none", fontSize: "0.88rem", fontWeight: 600,
            color: "hsl(var(--fg2))", background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))", padding: "0.5rem 1rem",
            borderRadius: "999px", transition: "all 0.2s",
          }}
        >
          <ArrowLeft size={16} /> Voltar ao Início
        </Link>
      </div>

      <Suspense
        fallback={
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
            <Loader2 size={36} className="spin" style={{ color: "hsl(var(--p))" }} />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
