"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Image as ImageIcon } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import Toggle from "@/components/ui/Toggle";
import SettingsSection from "../SettingsSection";

/**
 * "Convite em imagem": the invitation as one image per guest
 * (src/lib/invite-image.ts) — whether WhatsApp messages carry it by default,
 * and a preview for a sample guest (GET /api/invitations/[id]/invite-image).
 */
export default function InviteImageSettings() {
  const { inv, updateInv } = useSettingsContext();
  // Bumped on every "Ver"/"Atualizar" so the image is re-requested after
  // other settings have been autosaved.
  const [previewVersion, setPreviewVersion] = useState<number | null>(null);
  const [previewState, setPreviewState] = useState<"loading" | "ready" | "error">("loading");
  if (!inv) return null;

  const showPreview = () => {
    setPreviewState("loading");
    setPreviewVersion((v) => (v ?? 0) + 1);
  };

  return (
    <SettingsSection
      id="invite-image" icon={<ImageIcon size={18} />} title="Convite em imagem"
      summary={inv.sendInviteImage ? "Vai com as mensagens de WhatsApp." : "O convite numa imagem, para enviar ou imprimir."}
    >
      <p className="settings-hint" style={{ marginTop: 0 }}>
        É o mesmo cartão que o convidado recebe quando confirma (a vossa foto, os nomes, a data e o programa, no estilo escolhido em RSVP › Cartão de confirmação), mas como convite: com o link pessoal para confirmar e a mesa, quando já revelada.
        O de cada um pode ser descarregado em foto ou PDF na ficha do convidado, em <Link href={`/dashboard/${inv.id}/guests`} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Convidados</Link>.
      </p>
      <div className="settings-option-row">
        <div>
          <label className="label">Enviar com as mensagens de WhatsApp</label>
          <p className="settings-hint" style={{ margin: 0 }}>A mensagem vai como legenda da imagem. Ao enviar a um só convidado, pode tirá-la nesse envio.</p>
        </div>
        <Toggle label="Enviar o convite em imagem com as mensagens de WhatsApp" enabled={!!inv.sendInviteImage} onToggle={(v) => updateInv({ sendInviteImage: v })} />
      </div>
      <div>
        <button
          type="button"
          onClick={showPreview}
          style={{ background: "transparent", border: "none", color: "hsl(var(--p))", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline" }}
        >
          {previewVersion === null ? "Ver pré-visualização" : "Atualizar pré-visualização"}
        </button>
        {previewVersion !== null && (
          <div style={{ marginTop: "0.75rem", maxWidth: 320 }}>
            {previewState === "loading" && <p role="status" style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>A gerar a imagem…</p>}
            {previewState === "error" && <p role="status" style={{ fontSize: "0.75rem", color: "hsl(var(--error))" }}>Não foi possível gerar a pré-visualização.</p>}
            <img
              key={previewVersion}
              src={`/api/invitations/${inv.id}/invite-image?v=${previewVersion}`}
              alt="Pré-visualização do convite em imagem"
              onLoad={() => setPreviewState("ready")}
              onError={() => setPreviewState("error")}
              style={{ width: "100%", height: "auto", borderRadius: "0.75rem", border: "1px solid hsl(var(--border))", display: previewState === "ready" ? "block" : "none" }}
            />
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
