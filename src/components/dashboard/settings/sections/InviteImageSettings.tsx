"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Image as ImageIcon } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import Toggle from "@/components/ui/Toggle";
import SettingsSection from "../SettingsSection";
import { resolveInviteImageStyle } from "@/lib/invite-image";

const STYLES = [
  { id: "card", label: "Como o cartão de confirmação", hint: "O mesmo cartão que o convidado recebe quando confirma (a vossa foto, os nomes, a data e o programa, no estilo escolhido em RSVP › Cartão de confirmação), mas como convite." },
  { id: "seal", label: "Painel com selo", hint: "Um painel em arco com as vossas iniciais num selo de cera, a data em três quadros, o programa com «como chegar», a mesa vista de cima, o versículo e a vossa nota." },
] as const;

/**
 * "Convite em imagem": the invitation as one image per guest
 * (src/lib/invite-image.ts) — its style, whether WhatsApp messages carry it
 * by default, and a preview for a sample guest
 * (GET /api/invitations/[id]/invite-image).
 */
export default function InviteImageSettings() {
  const { inv, updateInv } = useSettingsContext();
  // Bumped on every "Ver"/"Atualizar" so the image is re-requested after
  // other settings have been autosaved.
  const [previewVersion, setPreviewVersion] = useState<number | null>(null);
  const [previewState, setPreviewState] = useState<"loading" | "ready" | "error">("loading");
  if (!inv) return null;
  const style = resolveInviteImageStyle(inv.inviteImageStyle);

  const showPreview = () => {
    setPreviewState("loading");
    setPreviewVersion((v) => (v ?? 0) + 1);
  };

  return (
    <SettingsSection
      id="invite-image" icon={<ImageIcon size={18} />} title="Convite em imagem"
      summary={`${STYLES.find((st) => st.id === style)!.label}${inv.sendInviteImage ? " · vai com as mensagens de WhatsApp" : ""}`}
    >
      <div className="field">
        <label className="label">Estilo</label>
        <div role="radiogroup" aria-label="Estilo do convite em imagem" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))", gap: "0.5rem" }}>
          {STYLES.map((st) => {
            const on = style === st.id;
            return (
              <button key={st.id} type="button" role="radio" aria-checked={on} className={`btn ${on ? "btn-primary" : "btn-ghost"}`} style={{ padding: "0.6rem", fontSize: "0.8rem", color: on ? "white" : undefined }}
                onClick={() => { updateInv({ inviteImageStyle: st.id === "card" ? null : st.id }); if (previewVersion !== null) showPreview(); }}>
                {st.label}
              </button>
            );
          })}
        </div>
        <p className="settings-hint">{STYLES.find((st) => st.id === style)!.hint}</p>
      </div>
      <p className="settings-hint" style={{ marginTop: 0 }}>
        Cada convidado tem o seu, com o nome dele, o link pessoal para confirmar e a mesa, quando já revelada.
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
              src={`/api/invitations/${inv.id}/invite-image?style=${style}&v=${previewVersion}`}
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
