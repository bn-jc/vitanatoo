"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import { Smartphone } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";

export default function InvitePreviewPanel() {
  const { inv } = useSettingsContext();

  if (!inv) return null;

  return (
    <div className="simulator-column" style={{ position: "sticky", top: "5.5rem", height: "calc(100vh - 8rem)", display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h4 style={{ margin: 0, fontWeight: 700, fontSize: "0.85rem", color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: "0.35rem" }}>
          <Smartphone size={14} /> Antevisão do Convite
        </h4>
        <button
          type="button"
          onClick={() => {
            const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
            if (iframe) iframe.src = iframe.src;
          }}
          className="btn btn-ghost"
          style={{ padding: "0.35rem 0.75rem", fontSize: "0.72rem", borderRadius: "999px", fontWeight: 700 }}
        >
          Atualizar Preview
        </button>
      </div>

      {/* Mobile Phone Mockup */}
      <div style={{
        flex: 1,
        background: "hsl(var(--card))",
        border: "10px solid #1a1a1a",
        borderRadius: "2rem",
        boxShadow: "0 20px 40px -10px rgba(0,0,0,0.5), 0 0 0 1px hsl(var(--border))",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        minHeight: "450px",
        maxHeight: "680px",
        aspectRatio: "9/18"
      }}>
        {/* Speaker Notch */}
        <div style={{
          position: "absolute",
          top: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "90px",
          height: "14px",
          background: "#1a1a1a",
          borderBottomLeftRadius: "0.75rem",
          borderBottomRightRadius: "0.75rem",
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.25rem"
        }}>
          <div style={{ width: "24px", height: "2px", background: "#333", borderRadius: "1px" }} />
          <div style={{ width: "4px", height: "4px", background: "#222", borderRadius: "50%" }} />
        </div>

        {/* Iframe */}
        <iframe
          id="preview-iframe"
          src={invitePreviewPath(inv)}
          style={{
            width: "100%",
            height: "100%",
            border: "none",
            background: "hsl(var(--bg))"
          }}
        />
      </div>
    </div>
  );
}
