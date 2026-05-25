"use client";
import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Phone, Lock, ArrowRight, Loader2, User as UserIcon, AlertCircle, ArrowLeft } from "lucide-react";
import { authenticate, signup } from "@/lib/users";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ phone: "", password: "", name: "" });

  const mode = searchParams.get("mode") === "signup" ? "signup" : "login";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === "login") {
        const res = await authenticate(form.phone, form.password);
        console.log("Auth login result:", res);
        if (res && res.user) {
          if (res.user.role === "ADMIN" || res.user.role === "ACCOUNTING") {
            router.push("/dashboard/admin");
          } else {
            router.push("/dashboard");
          }
        } else {
          setError((res && res.error) || "Credenciais inválidas ou utilizador não existe.");
          setLoading(false);
        }
      } else {
        const res = await signup({ phone: form.phone, password: form.password, name: form.name });
        console.log("Auth signup result:", res);
        if (res && res.user) {
          router.push("/onboarding");
        } else {
          setError((res && res.error) || "Erro ao criar conta.");
          setLoading(false);
        }
      }
    } catch (err: any) {
      console.error("Auth submit exception caught:", err);
      setError(err?.message || "Ocorreu um erro inesperado. Por favor, tente novamente.");
      setLoading(false);
    }
  };

  return (
    <div className="auth-card anim-up" style={{ maxWidth: 480 }}>
      {/* Logo */}
      <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.25rem" }}>
          <div className="brand-icon" style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1.1rem" }}>
            <Heart fill="white" color="white" size={24} />
          </div>
        </div>
        <h1 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
          {mode === "login" ? "Bem-vindo de volta" : "Criar Conta"}
        </h1>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
          {mode === "login" ? "Entre para gerir o seu convite." : "Registe-se para começar a criar o seu convite."}
        </p>
      </div>

      {error && (
        <div style={{ 
          background: "rgba(248, 113, 113, 0.08)", 
          color: "#F87171", 
          padding: "1rem 1.25rem", 
          borderRadius: "12px", 
          marginBottom: "1.5rem", 
          display: "flex", 
          alignItems: "center", 
          gap: "0.75rem", 
          fontSize: "0.92rem", 
          border: "1px solid rgba(248, 113, 113, 0.25)",
          boxShadow: "0 4px 12px rgba(248, 113, 113, 0.05)",
          fontWeight: 500,
          lineHeight: 1.4
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0, color: "#F87171" }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {mode === "signup" && (
          <div className="field">
            <label className="label">Nome Completo</label>
            <div className="input-wrap">
              <UserIcon className="input-icon" size={17} />
              <input
                type="text" required placeholder="Ex: Maria João" className="input"
                value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              />
            </div>
          </div>
        )}

        <div className="field">
          <label className="label">Telemóvel</label>
          <div className="input-wrap">
            <Phone className="input-icon" size={17} />
            <input
              type="tel" required placeholder="84 000 0000" className="input"
              value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            />
          </div>
        </div>

        <div className="field">
          <label className="label">Palavra-passe</label>
          <div className="input-wrap">
            <Lock className="input-icon" size={17} />
            <input
              type="password" required placeholder="••••••••" className="input"
              value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: "0.5rem", fontSize: "1rem", color: "white" }} disabled={loading}>
          {loading ? <Loader2 size={20} className="spin" /> : <><span>{mode === "login" ? "Entrar" : "Criar Conta"}</span><ArrowRight size={18} /></>}
        </button>
        {mode === "signup" && (
          <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", textAlign: "center", marginTop: "0.5rem", lineHeight: 1.4 }}>
            Ao criar conta, confirma que leu e aceita os nossos <Link href="/terms" style={{ color: "hsl(var(--p))", textDecoration: "underline", fontWeight: 600 }}>Termos e Condições de Serviço</Link>.
          </p>
        )}
      </form>

      <p style={{ textAlign: "center", marginTop: "2rem", fontSize: "0.9rem", color: "hsl(var(--fg2))" }}>
        {mode === "login" ? "Ainda não tem conta?" : "Já tem uma conta?"}{" "}
        <Link 
          href={mode === "login" ? "/login?mode=signup" : "/login?mode=login"}
          style={{
            color: "hsl(var(--p))",
            fontWeight: 700,
            textDecoration: "none",
            padding: "0.8rem 0.6rem",
            display: "inline-flex",
            alignItems: "center",
            touchAction: "manipulation",
            WebkitTapHighlightColor: "transparent",
          }}>
          {mode === "login" ? "Criar conta" : "Fazer login"}
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="auth-page" style={{ position: "relative" }}>
      <div className="mesh-bg" />
      
      {/* Voltar ao Início link */}
      <div style={{ position: "absolute", top: "1.5rem", left: "1.5rem", zIndex: 10 }}>
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", fontSize: "0.88rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "0.5rem 1rem", borderRadius: "999px", transition: "all 0.2s" }}>
          <ArrowLeft size={16} /> Voltar ao Início
        </Link>
      </div>

      <Suspense fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
          <Loader2 size={36} className="spin" style={{ color: "hsl(var(--p))" }} />
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}
