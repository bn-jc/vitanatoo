"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Loader2, Copy, Trash2, AlertTriangle } from "lucide-react";
import { useSettingsContext } from "../SettingsContext";
import { useToast } from "@/components/ui/Toast";
import CloneInvitationModal from "@/components/dashboard/settings/CloneInvitationModal";
import ThankYouSettingsCard from "@/components/dashboard/settings/ThankYouSettingsCard";
import { cloneInvitation, deleteInvitation } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";
import { LINK_LOCKED, linkLocked } from "@/lib/event-locks";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import PaidPlanNote from "@/components/dashboard/PaidPlanNote";
import { invitationNames } from "@/lib/couple-names";

export default function SettingsAdvancedPage() {
  const {
    inv,
    updateInv,
    setConfirmModal,
  } = useSettingsContext();
  const router = useRouter();
  const { mode } = useInstance();
  const { success, error } = useToast();
  const [slugInput, setSlugInput] = useState(inv?.slug ?? "");
  const [savingSlug, setSavingSlug] = useState(false);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // One of us, in the customer's account or their own, can still change the link once published.
  const [admin, setAdmin] = useState(false);
  useEffect(() => { void getCurrentUser().then((user) => setAdmin(!!user?.actingAdmin || !!user?.isAdmin)); }, []);

  if (!inv) return null;

  const handleClone = async (options: { title: string; includeGuests: boolean; includeTables: boolean }) => {
    try {
      const cloned = await cloneInvitation(inv.id, options);
      if (!cloned) throw new Error("Não foi possível duplicar o convite.");
      success("Convite duplicado com sucesso!");
      setShowCloneModal(false);
      router.push(`/dashboard/${cloned.id}`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao duplicar convite");
    }
  };

  const fixedLink = !admin && linkLocked(mode, inv);
  const slugChanged = slugInput !== (inv.slug ?? "");
  const previewOrigin = typeof window !== "undefined" ? window.location.origin : "";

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
      description: `Tem a certeza que deseja apagar "${invitationNames(inv, "bride-first")}"? Isto elimina permanentemente todos os convidados, mensagens, mesas e ficheiros associados. Esta ação não pode ser desfeita.`,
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
      <div style={{ display: "grid", gap: "1rem" }}>
        <h2 className="settings-group-title">Mensagens automáticas por WhatsApp</h2>
        {isFreeEvent(mode, inv) ? (
          <PaidPlanNote invitationId={inv.id}>
            No plano Grátis, a Vitana não envia mensagens por si. Com um plano, envia a confirmação a quem responde, o lembrete antes do prazo e o agradecimento depois do evento.
          </PaidPlanNote>
        ) : <>
          <p className="settings-hint" style={{ margin: "0 0.25rem" }}>
            As que vão para os convidados quando respondem, e o lembrete antes do prazo, estão em Secções › Confirmar Presença.
          </p>
          <ThankYouSettingsCard inv={inv} updateInv={updateInv} />
        </>}
      </div>

      {/* Invitation URL */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Link2 size={20} className="grad" /></div>
          <div>
            <h3 style={{ fontWeight: 700 }}>URL do Convite</h3>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
              Identifica este convite nos links dos convidados. Útil se tiver mais de um convite (ex: uma festa em dois dias).
            </p>
          </div>
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="advanced-identificador-ex-sabado-domingo" className="label">Identificador (ex: sabado, domingo)</label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input id="advanced-identificador-ex-sabado-domingo"
              type="text"
              className="input"
              value={slugInput}
              disabled={fixedLink}
              aria-describedby="advanced-link-hint"
              onChange={e => setSlugInput(e.target.value)}
              placeholder="sabado"
            />
            {!fixedLink && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ color: "white", flexShrink: 0 }}
                onClick={handleSaveSlug}
                disabled={!slugChanged || savingSlug || !slugInput.trim()}
              >
                {savingSlug ? <Loader2 size={16} className="spin" /> : "Guardar"}
              </button>
            )}
          </div>
          <p id="advanced-link-hint" style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
            Os links dos convidados ficam <code style={{ overflowWrap: "anywhere" }}>{previewOrigin}/{inv.ownerHandle ? `${inv.ownerHandle}/` : ""}{slugInput || "…"}/{"{convidado}"}</code>. {fixedLink ? LINK_LOCKED : linkLocked(mode, inv) || mode !== "platform" ? "Alterar isto muda todos os links já partilhados." : "Só o pode mudar antes de publicar o convite."}
          </p>
        </div>
      </div>

      {/* Clone invitation */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Copy size={20} className="grad" /></div>
          <div>
            <h3 style={{ fontWeight: 700 }}>Duplicar Convite</h3>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
              {mode === "platform" ? "Crie um novo convite, para outro evento, com o mesmo design e configurações. Para outro dia do mesmo evento, use «Adicionar outro dia», em Geral." : "Crie um novo convite com o mesmo design e configurações — ideal para uma festa em dois dias."}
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

      <CloneInvitationModal
        show={showCloneModal}
        withTables={!isFreeEvent(mode, inv)}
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
            <h3 style={{ fontWeight: 700, color: "hsl(var(--error))" }}>Zona de Perigo</h3>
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
