"use client";
import React from "react";
import { Image as ImageIcon } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import { uploadLabel } from "./uploadLabel";
import CoverFocusPicker from "../CoverFocusPicker";
import { validFocus } from "@/lib/cover-focus";
import { CLOSING_SIGNATURE_MAX_LENGTH, CLOSING_TEXT_MAX_LENGTH } from "@/lib/invite-options";

/** The closing photo's box on the invite (ClosingPhoto.tsx): 4:5. */
const CLOSING_PREVIEWS = [{ label: "Convite", width: 64, height: 80 }];

/** "Foto final": a photo (e.g. the family's) and a few words at the very end of the invitation. Optional. */
export default function ClosingPhotoSettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect } = useSettingsContext();
  if (!inv) return null;
  const text = inv.closingText?.trim();
  const summary = inv.closingImage
    ? `Uma foto${text ? " e um texto" : ""}, no fim do convite.`
    : text ? `«${text.length > 60 ? `${text.slice(0, 60)}…` : text}»` : "Uma foto e umas palavras no fim do convite. Opcional.";
  return (
    <SettingsSection id="closing-photo" icon={<ImageIcon size={18} />} title="Foto final" previewTarget="closing-photo" summary={summary}>
      <div className="field">
        <label className="label">Foto (opcional)</label>
        <div style={{ maxWidth: 300 }}>
          <PhotoUploadTile
            field="closingImage" imageUrl={inv.closingImage || undefined} uploading={uploading}
            uploadLabel={uploadLabel("closingImage", uploadProgress, uploadFileIndex, uploadTotalFiles)}
            height="140px" changeLabel="Alterar Imagem" onFileSelect={handleFileSelect}
          />
        </div>
        {inv.closingImage && uploading !== "closingImage" && (
          <button type="button" className="btn btn-ghost" style={{ marginTop: "0.5rem", padding: "0.4rem 0.8rem", fontSize: "0.85rem" }} onClick={() => updateInv({ closingImage: null, closingFocus: null })}>
            Remover foto
          </button>
        )}
      </div>
      {inv.closingImage && uploading !== "closingImage" && (
        <CoverFocusPicker
          imageUrl={inv.closingImage}
          focus={validFocus(inv.closingFocus)}
          onChange={(closingFocus) => updateInv({ closingFocus })}
          label="Ponto de foco da foto final"
          hint="Toque na parte da foto que deve ficar sempre à vista. No convite a foto fica um pouco mais alta do que larga."
          previews={CLOSING_PREVIEWS}
        />
      )}
      <div className="field">
        <label htmlFor="closing-photo-text" className="label">Texto (opcional)</label>
        <textarea id="closing-photo-text" className="input" rows={4} maxLength={CLOSING_TEXT_MAX_LENGTH} style={{ borderRadius: "1rem", width: "100%", resize: "vertical" }} placeholder="Obrigado por fazerem parte deste dia." value={inv.closingText || ""} onChange={(e) => updateInv({ closingText: e.target.value })} />
        <p className="settings-hint">Aparece por baixo da foto, no fim do convite. A primeira linha fica em destaque; mude de linha para começar outra frase. Deixe a foto e o texto vazios para não mostrar.</p>
      </div>
      <div className="field">
        <label htmlFor="closing-photo-signature" className="label">Assinatura (opcional)</label>
        <input id="closing-photo-signature" className="input" maxLength={CLOSING_SIGNATURE_MAX_LENGTH} placeholder="Com amor, Família Silva" value={inv.closingSignature || ""} onChange={(e) => updateInv({ closingSignature: e.target.value })} />
        <p className="settings-hint">Fica por baixo do texto, com letra de mão.</p>
      </div>
    </SettingsSection>
  );
}
