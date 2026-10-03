"use client";
import { Smartphone, X } from "lucide-react";
import Portal from "@/components/ui/Portal";

interface MobilePreviewDrawerProps {
  show: boolean;
  onClose: () => void;
  /** The invitation's preview page (see invitePreviewPath()). */
  previewPath: string | null | undefined;
}

export default function MobilePreviewDrawer({ show, onClose, previewPath }: MobilePreviewDrawerProps) {
  if (!show) return null;

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 500,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(8px)",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center"
        }}
      >
        <div
          className="anim-up"
          style={{
            width: "100%",
            maxWidth: "500px",
            height: "90dvh",
            background: "hsl(var(--bg))",
            borderTopLeftRadius: "2rem",
            borderTopRightRadius: "2rem",
            border: "1px solid hsl(var(--border))",
            borderBottom: "none",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            boxShadow: "0 -10px 40px rgba(0,0,0,0.3)"
          }}
        >
          <div style={{ width: "40px", height: "4px", background: "hsl(var(--border))", borderRadius: "2px", margin: "0.75rem auto 0.25rem auto" }} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem 1.5rem 1rem 1.5rem", borderBottom: "1px solid hsl(var(--border)/0.5)" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
              <Smartphone size={18} /> Antevisão do Convite
            </h3>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                onClick={() => {
                  const iframe = document.getElementById("mobile-preview-iframe") as HTMLIFrameElement;
                  if (iframe) iframe.src = iframe.src;
                }}
                className="btn btn-ghost"
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", fontWeight: 700, borderRadius: "999px" }}
              >
                Atualizar
              </button>
              <button
                type="button"
                onClick={onClose}
                className="icon-btn"
                style={{ width: "32px", height: "32px" }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div style={{ flex: 1, background: "hsl(var(--bg))", position: "relative" }}>
            <iframe
              id="mobile-preview-iframe"
              src={previewPath ?? undefined}
              style={{
                width: "100%",
                height: "100%",
                border: "none"
              }}
            />
          </div>
        </div>
      </div>
    </Portal>
  );
}
