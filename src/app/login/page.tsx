"use client";
import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Heart, Phone, ArrowRight, Loader2, User as UserIcon,
  AlertCircle, ArrowLeft, MessageSquare, RotateCcw, CheckCircle2,
} from "lucide-react";
import { authenticate, signup, verifyOtp } from "@/lib/users";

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
type Step = "phone" | "otp";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<"login" | "signup">(
    searchParams.get("mode") === "signup" ? "signup" : "login"
  );
  const [step, setStep] = useState<Step>("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFoundPhone, setNotFoundPhone] = useState<string | null>(null); // for "not found" offer

  // Step 1 fields
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");

  // Step 2 fields
  const [otp, setOtp] = useState("");
  const [initialWait, setInitialWait] = useState(60);

  // -------------------------------------------------------------------------
  // Step 1 — send OTP
  // -------------------------------------------------------------------------
  const submitPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotFoundPhone(null);

    try {
      if (mode === "login") {
        const res = await authenticate(phone);

        if (res.notFound) {
          setNotFoundPhone(phone); // show offer to signup
          setLoading(false);
          return;
        }
        if (res.error) {
          setError(res.error);
          if (res.waitSeconds) setInitialWait(res.waitSeconds);
          setLoading(false);
          return;
        }
        setStep("otp");

      } else {
        const res = await signup({ phone, name });
        if (res.error) {
          setError(res.error);
          setLoading(false);
          return;
        }
        setStep("otp");
      }
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro inesperado.");
    }

    setLoading(false);
  };

  // -------------------------------------------------------------------------
  // Step 2 — verify OTP
  // -------------------------------------------------------------------------
  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Introduza os 6 dígitos do código.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await verifyOtp(phone, otp);

      if (res.error) {
        setError(res.error);
        setOtp("");
        setLoading(false);
        return;
      }

      if (res.user) {
        const { role } = res.user;
        if (role === "ADMIN" || role === "ACCOUNTING") {
          router.push("/dashboard/admin");
        } else if (mode === "signup") {
          router.push("/onboarding");
        } else {
          router.push("/dashboard");
        }
      }
    } catch (err: any) {
      setError(err?.message || "Ocorreu um erro inesperado.");
      setLoading(false);
    }
  };

  // Resend — re-calls the same login/signup endpoint
  const handleResend = async (): Promise<number | null> => {
    setError(null);
    const res = mode === "login"
      ? await authenticate(phone)
      : await signup({ phone, name });

    if ((res as any).waitSeconds) return (res as any).waitSeconds;
    if (res.error) setError(res.error);
    return null;
  };

  // Switch mode and reset
  const switchMode = (next: "login" | "signup", prefillPhone?: string) => {
    setMode(next);
    setStep("phone");
    setError(null);
    setNotFoundPhone(null);
    setOtp("");
    if (prefillPhone) setPhone(prefillPhone);
  };

  // -------------------------------------------------------------------------
  const maskedPhone = `+258 ${phone.replace(/\D/g, "").slice(0, 2)} *** ${phone.replace(/\D/g, "").slice(-3)}`;

  return (
    <div className="auth-card anim-up" style={{ maxWidth: 480 }}>
      {/* Logo */}
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.25rem" }}>
          <div className="brand-icon" style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1.1rem" }}>
            <Heart fill="white" color="white" size={24} />
          </div>
        </div>
        {step === "phone" ? (
          <>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              {mode === "login" ? "Bem-vindo de volta" : "Criar Conta"}
            </h1>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
              {mode === "login"
                ? "Introduza o seu número para receber um código de acesso."
                : "Registe-se para começar a criar o seu convite."}
            </p>
          </>
        ) : (
          <>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.85rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Verificar Número
            </h1>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
              Código enviado para <strong style={{ color: "hsl(var(--fg))" }}>{maskedPhone}</strong>
            </p>
          </>
        )}
      </div>

      {/* Step progress dots */}
      <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginBottom: "2rem" }}>
        {(["phone", "otp"] as Step[]).map((s, i) => (
          <div
            key={s}
            style={{
              width: step === s ? "1.5rem" : "0.5rem",
              height: "0.5rem",
              borderRadius: "999px",
              background: step === s || (i === 0 && step === "otp")
                ? "hsl(var(--p))"
                : "hsl(var(--border))",
              transition: "width 0.3s, background 0.3s",
            }}
          />
        ))}
      </div>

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

      {/* Step 1 — Phone */}
      {step === "phone" && !notFoundPhone && (
        <form onSubmit={submitPhone} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {mode === "signup" && (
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
          )}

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
            style={{ marginTop: "0.25rem", fontSize: "1rem", color: "white" }}
            disabled={loading}
          >
            {loading
              ? <Loader2 size={20} className="spin" />
              : <><MessageSquare size={17} /><span>Enviar Código</span><ArrowRight size={17} /></>}
          </button>

          {mode === "signup" && (
            <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", textAlign: "center", lineHeight: 1.4 }}>
              Ao criar conta, aceita os nossos{" "}
              <Link href="/terms" style={{ color: "hsl(var(--p))", textDecoration: "underline", fontWeight: 600 }}>
                Termos e Condições
              </Link>.
            </p>
          )}
        </form>
      )}

      {/* Step 2 — OTP */}
      {step === "otp" && (
        <form onSubmit={submitOtp} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <OtpInput value={otp} onChange={setOtp} disabled={loading} />

          <button
            type="submit"
            className="btn btn-primary"
            style={{ fontSize: "1rem", color: "white" }}
            disabled={loading || otp.length !== 6}
          >
            {loading
              ? <Loader2 size={20} className="spin" />
              : <><CheckCircle2 size={17} /><span>Verificar Código</span></>}
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => { setStep("phone"); setError(null); setOtp(""); }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "hsl(var(--fg2))",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              <ArrowLeft size={14} /> Alterar número
            </button>
            <ResendButton onResend={handleResend} initialWait={initialWait} />
          </div>
        </form>
      )}

      {/* Mode toggle */}
      {step === "phone" && !notFoundPhone && (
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
