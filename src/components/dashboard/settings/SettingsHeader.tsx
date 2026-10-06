"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  Heart, ArrowLeft, Save, Check, Loader2, ExternalLink as ExtLink, Eye, EyeOff, Smartphone, AlertCircle, LogOut,
} from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { formatCoupleNames } from "@/lib/couple-names";

function getTabTitle(pathname: string): string {
  if (pathname.endsWith("/media")) return "Design";
  if (pathname.endsWith("/sections")) return "Funcionalidades";
  if (pathname.endsWith("/texts")) return "Textos";
  if (pathname.endsWith("/registry")) return "Presentes";
  if (pathname.endsWith("/advanced")) return "Avançado";
  return "Geral";
}

export default function SettingsHeader() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const router = useRouter();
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
    setConfirmModal,
  } = useSettingsContext();

  if (!inv) return null;

  const blocked = isDirty && saveProblems.length > 0;
  const failed = isDirty && autoSaveStatus === "error";

  // Leaving the settings with changes the auto-save hasn't sent yet saves
  // them first; if that can't happen (a name to fix, no connection), ask
  // before throwing them away.
  const leave = async (e: React.MouseEvent, href: string) => {
    if (!isDirty) return;
    e.preventDefault();
    if (saveProblems.length === 0 && await handleSave()) {
      router.push(href);
      return;
    }
    setConfirmModal({
      show: true,
      title: "Sair sem guardar?",
      description: saveProblems.length > 0
        ? `Há alterações por guardar que não podem ser guardadas: ${saveProblems.join(" · ")} Se sair agora, perde-as.`
        : "Não foi possível guardar as últimas alterações. Se sair agora, perde-as.",
      confirmText: "Sair sem guardar",
      icon: LogOut,
      onConfirm: () => router.push(href),
    });
  };

  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        {/* On phones: arrow-only back button, no divider and a narrower save
            button, plus minWidth: 0 / flexShrink: 0 so the actions stay on
            screen (same approach as the overview and guest tabs' headers). */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", minWidth: 0 }}>
          <Link href={`/dashboard/${id}`} onClick={(e) => leave(e, `/dashboard/${id}`)} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }} aria-label="Painel do Convite">
            <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span>
          </Link>
          <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
          <Link href="/dashboard" onClick={(e) => leave(e, "/dashboard")} className="brand hide-mobile" style={{ textDecoration: "none" }}>
            <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
            <span className="brand-name" style={{ fontSize: "1.1rem" }}>{formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}</span>
          </Link>
        </div>

        <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
          Configurações - {getTabTitle(pathname)}
        </h2>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexShrink: 0 }}>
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
            className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
            onClick={() => window.open(invitePreviewPath(inv), "_blank")}>
            <ExtLink size={15} /> <span className="hide-mobile">Ver Convite</span>
          </button>
          <button
            type="button"
            className={`btn btn-primary settings-save-btn ${isDirty ? "btn-dirty" : ""}`}
            style={{ fontSize: "0.875rem", color: "white", background: blocked || failed ? "hsl(0 72% 50%)" : undefined }}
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
        </div>
      </div>
    </header>
  );
}
