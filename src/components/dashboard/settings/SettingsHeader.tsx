"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  Heart, ArrowLeft, Save, Check, Loader2, ExternalLink as ExtLink, Eye, EyeOff, Smartphone,
} from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/layout";
import ThemeToggle from "@/components/ui/ThemeToggle";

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
  } = useSettingsContext();

  if (!inv) return null;

  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
            <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
          </Link>
          <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
          <Link href="/dashboard" className="brand hide-mobile" style={{ textDecoration: "none" }}>
            <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
            <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
          </Link>
        </div>

        <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
          Configurações - {getTabTitle(pathname)}
        </h2>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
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
            onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
            <ExtLink size={15} /> <span className="hide-mobile">Ver Convite</span>
          </button>
          <button
            className={`btn btn-primary ${isDirty ? "btn-dirty" : ""}`}
            style={{ padding: "0.5rem 1.5rem", fontSize: "0.875rem", color: "white" }}
            onClick={handleSave}
            disabled={loading || autoSaveStatus === "saving"}
          >
            {autoSaveStatus === "saving" || loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span className="hide-mobile" style={{ marginLeft: 6 }}>A guardar...</span>
              </>
            ) : autoSaveStatus === "saved" || saveMsg ? (
              <>
                <Check size={16} />
                <span className="hide-mobile" style={{ marginLeft: 6 }}>Guardado!</span>
              </>
            ) : isDirty ? (
              <>
                <Save size={16} />
                <span className="hide-mobile" style={{ marginLeft: 6 }}>Guardar *</span>
              </>
            ) : (
              <>
                <Check size={16} />
                <span className="hide-mobile" style={{ marginLeft: 6 }}>Guardado</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
