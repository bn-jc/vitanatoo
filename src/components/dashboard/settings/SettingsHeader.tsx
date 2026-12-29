"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import { useParams } from "next/navigation";
import {
  Save, Check, Loader2, ExternalLink as ExtLink, Eye, EyeOff, Smartphone, AlertCircle,
} from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { useLeaveSettings } from "@/hooks/settings/useLeaveSettings";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationHeader from "@/components/dashboard/InvitationNav";

export default function SettingsHeader() {
  const { id } = useParams<{ id: string }>();
  const {
    inv,
    showPreview,
    setShowPreview,
    isDirty,
    autoSaveStatus,
    handleSave,
    loading,
    saveMsg,
    setShowMobileDrawer,
    saveProblems,
  } = useSettingsContext();

  const leave = useLeaveSettings();

  if (!inv) return null;

  const blocked = isDirty && saveProblems.length > 0;
  const failed = isDirty && autoSaveStatus === "error";
  // Filled only while there's something to save: "Guardado" asks for nothing.
  const toSave = isDirty || loading || autoSaveStatus === "saving";

  return (
    <InvitationHeader
      id={id}
      inv={inv}
      active="edit"
      onNavigate={leave}
      actions={<>
          <ThemeToggle />
          <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
          <button
            type="button"
            className="icon-btn hide-mobile"
            title={showPreview ? "Ocultar antevisão" : "Mostrar antevisão"}
            aria-label={showPreview ? "Ocultar antevisão" : "Mostrar antevisão"}
            onClick={() => {
              const next = !showPreview;
              setShowPreview(next);
              localStorage.setItem("settingsShowPreview", String(next));
            }}
          >
            {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          <button
            type="button"
            className="icon-btn show-mobile-flex"
            style={{ display: "none" }}
            title="Antevisão do convite"
            aria-label="Antevisão do convite"
            onClick={() => setShowMobileDrawer(true)}
          >
            <Smartphone size={16} />
          </button>
          <button
            type="button"
            aria-label="Ver convite (abre noutro separador)"
            className="btn btn-ghost btn-sm"
            onClick={() => window.open(invitePreviewPath(inv), "_blank")}>
            <ExtLink size={15} aria-hidden="true" /> <span className="hide-mobile">Ver Convite</span>
          </button>
          <button
            type="button"
            className={`btn ${toSave ? "btn-primary" : "btn-ghost"} settings-save-btn ${isDirty ? "btn-dirty" : ""}`}
            style={{ fontSize: "0.875rem", color: toSave ? "white" : undefined, background: blocked || failed ? "hsl(0 72% 50%)" : undefined }}
            onClick={handleSave}
            disabled={loading || autoSaveStatus === "saving"}
            title={blocked ? saveProblems.join("\n") : failed ? "A última gravação falhou. Carregue para tentar de novo." : undefined}
          >
            {autoSaveStatus === "saving" || loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span style={{ marginLeft: 6 }}>A guardar...</span>
              </>
            ) : blocked ? (
              <>
                <AlertCircle size={16} />
                <span style={{ marginLeft: 6 }}>Corrigir</span>
              </>
            ) : failed ? (
              <>
                <AlertCircle size={16} />
                <span style={{ marginLeft: 6 }}>Repetir</span>
              </>
            ) : autoSaveStatus === "saved" || saveMsg ? (
              <>
                <Check size={16} />
                <span style={{ marginLeft: 6 }}>Guardado!</span>
              </>
            ) : isDirty ? (
              <>
                <Save size={16} />
                <span style={{ marginLeft: 6 }}>Guardar</span>
              </>
            ) : (
              <>
                <Check size={16} />
                <span style={{ marginLeft: 6 }}>Guardado</span>
              </>
            )}
          </button>
      </>}
    />
  );
}
