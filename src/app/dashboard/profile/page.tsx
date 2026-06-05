"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Heart, User, ArrowLeft, Save, Check, Loader2, Phone, LogOut } from "lucide-react";
import { getCurrentUser, logoutUser, saveUser, type User as UserType } from "@/lib/users";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);
  const [form, setForm] = useState({ name: "", password: "" });
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const data = await getCurrentUser();
      if (!data) {
        router.push("/login");
        return;
      }
      setUser(data);
      setForm({ name: data.name || "", password: "" });
    }
    load();
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Client-side password validation
    if (form.password && form.password.length < 6) {
      setPasswordError("A palavra-passe deve ter pelo menos 6 caracteres.");
      return;
    }
    setPasswordError(null);
    setLoading(true);
    
    const updated = await saveUser({ ...user, name: form.name, password: form.password });
    if (updated) {
      setUser(updated);
      setSaveMsg(true);
      setTimeout(() => setSaveMsg(false), 1500);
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
            <Link href="/dashboard" className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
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
            <div style={{ width: 80, height: 80, borderRadius: "50%", background: "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2)))", margin: "0 auto 1.5rem", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", fontWeight: 800, color: "white", boxShadow: "0 20px 40px hsl(var(--p)/0.3)" }}>
              {(user.name || "U").charAt(0).toUpperCase()}
            </div>
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", marginBottom: "0.25rem" }}>{user.name || "Utilizador"}</h2>
            <p style={{ color: "hsl(var(--fg2))", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
              <Phone size={14} /> {user.phone}
            </p>
          </div>

          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="field">
              <label className="label">Nome Completo</label>
              <div className="input-wrap">
                <User className="input-icon" size={17} />
                <input type="text" className="input" maxLength={100} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
            </div>

            <div className="field">
              <label className="label">Nova Palavra-passe</label>
              <div className="input-wrap">
                <Phone className="input-icon" size={17} style={{ opacity: 0 }} />
                <input type="password" placeholder="••••••••" className="input input-plain" value={form.password} onChange={e => {
                  setForm(p => ({ ...p, password: e.target.value }));
                  if (passwordError) setPasswordError(null);
                }} />
              </div>
              {passwordError && (
                <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>
                  ⚠️ {passwordError}
                </div>
              )}
            </div>

            <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <button type="submit" className="btn btn-primary" style={{ color: "white", width: "100%" }} disabled={loading}>
                {saveMsg ? <><Check size={18} /> Perfil Atualizado!</> : loading ? <Loader2 className="spin" size={18} /> : <><Save size={18} /> Guardar Alterações</>}
              </button>

              <button type="button" className="btn btn-ghost" style={{ width: "100%", color: "hsl(var(--error))", borderColor: "hsl(var(--error)/0.2)" }} onClick={logout}>
                <LogOut size={18} /> Terminar Sessão
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
