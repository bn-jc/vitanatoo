"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Sparkles, Link2, Loader2, Copy, Trash2, AlertTriangle } from "lucide-react";
import { useSettingsContext } from "../layout";
import { getTemplate } from "@/lib/templates";
import { useToast } from "@/components/ui/Toast";
import Toggle from "@/components/ui/Toggle";
import CloneInvitationModal from "@/components/dashboard/settings/CloneInvitationModal";
import { cloneInvitation, deleteInvitation } from "@/lib/invitations";

export default function SettingsAdvancedPage() {
  const {
    inv,
    updateInv,
    setConfirmModal,
  } = useSettingsContext();
  const router = useRouter();
  const { success, error } = useToast();
  const [slugInput, setSlugInput] = useState(inv?.slug ?? "");
  const [savingSlug, setSavingSlug] = useState(false);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!inv) return null;

  const handleClone = async (options: { title: string; includeGuests: boolean; includeTables: boolean }) => {
    try {
      const cloned = await cloneInvitation(inv.id, options);
      if (!cloned) throw new Error("Não foi possível duplicar o convite.");
      success("Convite duplicado com sucesso!");
      setShowCloneModal(false);
      router.push(`/dashboard/${cloned.id}`);
    } catch (err: any) {
      error(err.message || "Erro ao duplicar convite");
    }
  };

  const tmpl = getTemplate(inv.templateId || "onyx");
  const slugChanged = slugInput !== (inv.slug ?? "");
  const previewOrigin = typeof window !== "undefined" ? window.location.origin : "https://vitana.rsvp";

  const handleSaveSlug = async () => {
    setSavingSlug(true);
    try {
      const res = await fetch(`/api/invitations/${inv.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slugInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || "Erro ao guardar o URL do convite.");
        return;
      }
      setSlugInput(data.slug ?? "");
      updateInv({ slug: data.slug });
      success("URL do convite atualizado!");
    } catch {
      error("Erro ao guardar o URL do convite.");
    } finally {
      setSavingSlug(false);
    }
  };

  const handleDelete = () => {
    setConfirmModal({
      show: true,
      title: "Apagar Convite",
      description: `Tem a certeza que deseja apagar "${inv.brideName} & ${inv.groomName}"? Isto elimina permanentemente todos os convidados, mensagens, mesas e ficheiros associados. Esta ação não pode ser desfeita.`,
      confirmText: "Apagar Definitivamente",
      icon: Trash2,
      onConfirm: async () => {
        setDeleting(true);
        try {
          const ok = await deleteInvitation(inv.id);
          if (!ok) {
            error("Erro ao apagar o convite.");
            return;
          }
          success("Convite apagado.");
          router.push("/dashboard");
        } catch {
          error("Erro ao apagar o convite.");
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      {/* Invitation URL */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Link2 size={20} className="grad" /></div>
          <div>
            <h4 style={{ fontWeight: 700 }}>URL do Convite</h4>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
              Identifica este convite nos links dos convidados. Útil se tiver mais de um convite (ex: casamento em dois dias).
            </p>
          </div>
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label className="label">Identificador (ex: sabado, domingo)</label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              type="text"
              className="input"
              value={slugInput}
              onChange={e => setSlugInput(e.target.value)}
              placeholder="sabado"
            />
            <button
              type="button"
              className="btn btn-primary"
              style={{ color: "white", flexShrink: 0 }}
              onClick={handleSaveSlug}
              disabled={!slugChanged || savingSlug || !slugInput.trim()}
            >
              {savingSlug ? <Loader2 size={16} className="spin" /> : "Guardar"}
            </button>
          </div>
          <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
            Os links dos convidados ficam <code>{previewOrigin}/{slugInput || "…"}/{"{convidado}"}</code>. Alterar isto muda todos os links já partilhados.
          </p>
        </div>
      </div>

      {/* Clone invitation */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Copy size={20} className="grad" /></div>
          <div>
            <h4 style={{ fontWeight: 700 }}>Duplicar Convite</h4>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
              Crie um novo convite com o mesmo design e configurações — ideal para um casamento em dois dias.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setShowCloneModal(true)}
        >
          <Copy size={15} /> Duplicar este Convite
        </button>
      </div>

      {/* Entrance Screen (Splash) */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Ecrã de Boas-vindas (Splash)</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Mostra uma bela introdução interativa antes de abrir o convite.</p>
            </div>
          </div>
          <Toggle enabled={inv.showSplash !== false} onToggle={v => updateInv({ showSplash: v })} />
        </div>
      </div>

      {/* Effects & Animations */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Sparkles size={18} className="grad" /> Efeitos & Animações
        </h3>
        <p style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>
          Um overlay opcional sobre todo o convite.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2rem" }}>
          <div className="field">
            <label className="label">Efeito Especial (Overlay)</label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {[
                { id: 'none', label: 'Nenhum 🚫' },
                { id: 'petals', label: 'Pétalas 🌸' },
                { id: 'confetti', label: 'Confettis 🎉' }
              ].map(e => {
                const isSelected = (inv.specialEffect || tmpl.styles.specialEffect || 'none') === e.id;
                return (
                  <button
                    key={e.id}
                    type="button"
                    className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                    style={{
                      flex: 1,
                      minWidth: "140px",
                      padding: "0.8rem",
                      fontSize: "0.85rem",
                      color: isSelected ? "white" : undefined,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.35rem"
                    }}
                    onClick={() => updateInv({ specialEffect: e.id as any })}
                  >
                    {e.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <CloneInvitationModal
        show={showCloneModal}
        defaultTitle={`${inv.title} (Cópia)`}
        onClose={() => setShowCloneModal(false)}
        onConfirm={handleClone}
      />

      {/* Danger Zone */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem", border: "1px solid hsl(0 80% 55% / 0.35)" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem", background: "hsl(0 80% 60% / 0.15)" }}>
            <AlertTriangle size={20} color="hsl(0 80% 55%)" />
          </div>
          <div>
            <h4 style={{ fontWeight: 700, color: "hsl(0 80% 55%)" }}>Zona de Perigo</h4>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
              Apagar este convite é permanente e não pode ser desfeito.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "0.85rem 1.5rem",
            borderRadius: "999px",
            border: "1px solid hsl(0 80% 55% / 0.5)",
            background: "transparent",
            color: "hsl(0 80% 55%)",
            fontWeight: 700,
            cursor: "pointer",
          }}
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
          Apagar Convite
        </button>
      </div>
    </div>
  );
}
