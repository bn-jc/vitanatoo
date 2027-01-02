"use client";
import React from "react";
import { Mail } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import CoverFocusPicker from "../CoverFocusPicker";
import Toggle from "@/components/ui/Toggle";
import { REVEAL_COVER_STYLES, coverPhotoPosition } from "@/lib/cover-focus";
import { isBirthday } from "@/lib/invitation-types";
import { uploadLabel } from "./uploadLabel";

const STYLES = [
  { id: "envelope", label: "Envelope ✉️" },
  { id: "clean", label: "Limpo ✨" },
  { id: "hero", label: "Capa Foto 📸" },
  { id: "gatefold", label: "Deslizante 🚪" },
  { id: "seal", label: "Selo de Cera 🌿" },
  // Built around the birthday person's photo: birthdays only.
  { id: "regal", label: "Real 👑", birthdayOnly: true },
  // The age as candles; the thread that ties two names.
  { id: "candle", label: "Velas 🎂", birthdayOnly: true },
  { id: "slash", label: "Mangá 💥", birthdayOnly: true },
  { id: "penalty", label: "Penálti ⚽", birthdayOnly: true },
  { id: "bow", label: "Laço 🎀", birthdayOnly: true },
  { id: "binoculars", label: "Binóculos 🦁", birthdayOnly: true },
  { id: "record", label: "Disco 🎶", birthdayOnly: true },
  { id: "wrap", label: "Capulana 🧡", weddingOnly: true },
  { id: "knot", label: "Dar o nó ❤️", weddingOnly: true },
] as const;

/** The cover guests see before opening the invitation: on/off, style, photo and its two lines of text. */
export default function CoverSettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect } = useSettingsContext();
  if (!inv) return null;
  const style = STYLES.find((s) => s.id === (inv.splashStyle || "envelope"));
  return (
    <SettingsSection
      id="cover" icon={<Mail size={18} />} title="Capa (antes de abrir)"
      summary={`${style?.label ?? "Envelope"}${inv.splashImage ? " · com foto" : ""} · botão «${inv.splashButton || "Abrir Convite"}»`}
      enabled={inv.showSplash !== false} onToggle={(v) => updateInv({ showSplash: v })}
      defaultOpen
    >
      <div className="field">
        <label className="label">Estilo</label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(7rem, 1fr))", gap: "0.5rem" }}>
          {STYLES.filter((s) => (isBirthday(inv) ? !("weddingOnly" in s) : !("birthdayOnly" in s))).map((s) => {
            const on = (inv.splashStyle || "envelope") === s.id;
            return (
              <button key={s.id} type="button" aria-pressed={on} className={`btn ${on ? "btn-primary" : "btn-ghost"}`} style={{ padding: "0.6rem", fontSize: "0.8rem", color: on ? "white" : undefined }} onClick={() => updateInv({ splashStyle: s.id })}>
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="field">
        <label className="label">Foto da capa</label>
        <div style={{ maxWidth: 360 }}>
          <PhotoUploadTile field="splashImage" imageUrl={inv.splashImage} position={coverPhotoPosition(inv)} uploading={uploading} uploadLabel={uploadLabel("splashImage", uploadProgress, uploadFileIndex, uploadTotalFiles)} height="180px" changeLabel="Alterar Capa" onFileSelect={handleFileSelect} />
        </div>
      </div>
      {/* The sliding-doors cover shows no photo. */}
      {inv.splashImage && inv.splashStyle !== "gatefold" && uploading !== "splashImage" && (
        <CoverFocusPicker imageUrl={inv.splashImage} focus={inv.splashFocus} onChange={(splashFocus) => updateInv({ splashFocus })} />
      )}
      {inv.splashImage && (REVEAL_COVER_STYLES as readonly string[]).includes(inv.splashStyle || "envelope") && (
        <div className="settings-option-row">
          <div>
            <label className="label">Mostrar a foto nítida ao abrir</label>
            <p className="settings-hint" style={{ margin: 0 }}>
              Nesta capa a foto aparece desfocada. Ao abrir o convite, a foto aparece em ecrã inteiro durante uns segundos, com {isBirthday(inv) ? "o nome de quem faz anos" : "os vossos nomes"}.
            </p>
          </div>
          <Toggle label="Mostrar a foto nítida ao abrir" enabled={!!inv.splashReveal} onToggle={(v) => updateInv({ splashReveal: v })} />
        </div>
      )}
      <div className="settings-two-col">
        <div className="field">
          <label htmlFor="cover-settings-frase-da-capa" className="label">Frase da capa</label>
          <input id="cover-settings-frase-da-capa" type="text" className="input" placeholder={isBirthday(inv) ? "Convite de Aniversário" : "Convite de Casamento"} value={inv.splashIntro || ""} onChange={(e) => updateInv({ splashIntro: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="cover-settings-texto-do-botao" className="label">Texto do botão</label>
          <input id="cover-settings-texto-do-botao" type="text" className="input" placeholder="Abrir Convite" value={inv.splashButton || ""} onChange={(e) => updateInv({ splashButton: e.target.value })} />
        </div>
      </div>
    </SettingsSection>
  );
}
