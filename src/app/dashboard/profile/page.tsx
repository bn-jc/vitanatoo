"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, ArrowLeft, Save, Check, Loader2, Phone, Mail, LogOut } from "lucide-react";
import { getCurrentUser, logoutUser, saveUser, type User as UserType } from "@/lib/users";
import { useToast } from "@/components/ui/Toast";
import { validateEmail } from "@/lib/validation";
import { useInstance } from "@/lib/InstanceContext";
import { ChangePasswordCard } from "@/components/dashboard/profile/ChangePasswordCard";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "" });
  const { error: showError } = useToast();
  // The shared app logs in by WhatsApp code: no password to change or reset.
  const hasPassword = useInstance().mode !== "platform";

  useEffect(() => {
    async function load() {
      const data = await getCurrentUser();
      if (!data) {
        router.push("/login");
        return;
      }
      setUser(data);
      setForm({ name: data.name || "", email: data.email || "" });
    }
    load();
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const error = validateEmail(form.email);
    setEmailError(error);
    if (error) return;

    setLoading(true);
    const updated = await saveUser({ ...user, name: form.name, email: form.email });
    if (updated) {
      setUser(updated);
      setSaveMsg(true);
      setTimeout(() => setSaveMsg(false), 1500);
    } else {
      showError("Não foi possível guardar o perfil. Tente novamente.");
    }
    setLoading(false);
  };

  const logout = async () => {
    await logoutUser();
    router.push("/login");
  };

  if (!user) return null;

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href="/dashboard" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} /> Voltar
            </Link>
            <Link href="/dashboard" className="brand">
              <div className="brand-icon"><User size={16} color="white" /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>Meu Perfil</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: 640 }}>
        <div className="auth-card anim-up">
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <div style={{ width: 80, height: 80, borderRadius: "50%", background: "linear-gradient(135deg, hsl(var(--p-fill)), hsl(var(--p2)))", margin: "0 auto 1.5rem", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", fontWeight: 800, color: "white", boxShadow: "0 20px 40px hsl(var(--p)/0.3)" }}>
              {(user.name || "U").charAt(0).toUpperCase()}
            </div>
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", marginBottom: "0.25rem" }}>{user.name || "Utilizador"}</h2>
            <p style={{ color: "hsl(var(--fg2))", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
              <Phone size={14} /> {user.phone}
            </p>
          </div>

          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="field">
              <label htmlFor="profile-nome-completo" className="label">Nome Completo</label>
              <div className="input-wrap">
                <User className="input-icon" size={17} />
                <input id="profile-nome-completo" type="text" className="input" maxLength={100} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
            </div>

            <div className="field">
              <label htmlFor="profile-e-mail" className="label">E-mail</label>
              <div className="input-wrap">
                <Mail className="input-icon" size={17} />
                <input id="profile-e-mail"
                  type="email"
                  className="input"
                  placeholder="o.seu@email.com"
                  value={form.email}
                  onChange={e => { setForm(p => ({ ...p, email: e.target.value })); setEmailError(null); }}
                />
              </div>
              {emailError ? (
                <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {emailError}</div>
              ) : hasPassword && (
                <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", marginTop: "0.3rem" }}>
                  Usado para receber o código de redefinição caso esqueça a sua palavra-passe.
                </p>
              )}
            </div>

            <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <button type="submit" className="btn btn-primary" style={{ color: "white", width: "100%" }} disabled={loading}>
                {saveMsg ? <><Check size={18} /> Perfil Atualizado!</> : loading ? <Loader2 className="spin" size={18} /> : <><Save size={18} /> Guardar Alterações</>}
              </button>

            </div>
          </form>
        </div>

        {hasPassword && <ChangePasswordCard />}

        <button type="button" className="btn btn-ghost" style={{ width: "100%", marginTop: "1.5rem", color: "hsl(var(--error))" }} onClick={logout}>
          <LogOut size={18} /> Terminar Sessão
        </button>
      </main>
    </div>
  );
}
