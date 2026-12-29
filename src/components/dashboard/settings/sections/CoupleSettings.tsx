"use client";
import React from "react";
import { Heart } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import PhotoShapePicker, { type PhotoShapeId } from "../PhotoShapePicker";
import { getTemplate } from "@/lib/templates";
import { uploadLabel } from "./uploadLabel";
import CoverFocusPicker from "../CoverFocusPicker";
import { photoPosition, validFocus } from "@/lib/cover-focus";
import { isWedding } from "@/lib/invitation-types";

/** The photo shapes that crop the (square) couple photos, as the focus
 * picker's preview: taller than wide, so the sides are trimmed. The other
 * shapes are square (the whole photo shows) or "Sem Corte" (uncropped). */
const CROPPING_SHAPES: Record<string, { label: string; width: number; height: number }> = {
  arch: { label: "Arco", width: 56, height: 72 },
  polaroid: { label: "Polaroid", width: 62, height: 68 },
  default: { label: "Retrato", width: 56, height: 72 },
};

/** "O Casal": the two photos, their shape, and the words of the section where they meet. */
export default function CoupleSettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect } = useSettingsContext();
  if (!inv) return null;
  const wedding = isWedding(inv);
  const tmpl = getTemplate(inv.templateId || "onyx");
  const photos = [inv.brideImage, inv.groomImage].filter(Boolean).length;
  const cropShape = CROPPING_SHAPES[inv.photoShape || tmpl.styles.photoShape || "default"];
  return (
    <SettingsSection
      id="couple" icon={<Heart size={18} />} title="O Casal" previewTarget="couple-intro"
      summary={photos === 2 ? "Fotos dos dois" : photos === 1 ? "Falta uma foto" : "Fotos do casal e a frase onde se encontram."}
    >
      <div className="settings-two-col">
        {(["brideImage", "groomImage"] as const).map((f) => (
          <div key={f} className="field">
            <label className="label">{f === "brideImage" ? (wedding ? "Foto da Noiva" : "Foto dela") : wedding ? "Foto do Noivo" : "Foto dele"}</label>
            <PhotoUploadTile field={f} imageUrl={inv[f]} position={photoPosition(f === "brideImage" ? inv.brideFocus : inv.groomFocus)} uploading={uploading} uploadLabel={uploadLabel(f, uploadProgress, uploadFileIndex, uploadTotalFiles)} height="160px" changeLabel="Alterar Foto" onFileSelect={handleFileSelect} />
          </div>
        ))}
      </div>
      {cropShape && ([
        ["groomImage", "groomFocus", wedding ? "Posição da foto do noivo" : "Posição da foto dele"],
        ["brideImage", "brideFocus", wedding ? "Posição da foto da noiva" : "Posição da foto dela"],
      ] as const).map(([photo, focusField, label]) => {
        const url = inv[photo];
        if (!url || uploading === photo) return null;
        return (
          <CoverFocusPicker
            key={photo}
            imageUrl={url}
            focus={validFocus(inv[focusField])}
            onChange={(focus) => updateInv({ [focusField]: focus })}
            label={label}
            hint="Este formato corta os lados da foto. Arraste-a até ficar como quer."
            previews={[cropShape]}
          />
        );
      })}
      <div className="field">
        <label className="label">Formato das fotos</label>
        <PhotoShapePicker
          value={inv.photoShape || tmpl.styles.photoShape}
          onChange={(shape: PhotoShapeId) => updateInv({ photoShape: shape })}
          primaryColor={inv.customColors?.primary || tmpl.colors.primary}
          secondaryColor={inv.customColors?.secondary || tmpl.colors.secondary}
        />
      </div>
      <div className="settings-two-col">
        <div className="field">
          <label htmlFor="couple-settings-titulo" className="label">Título</label>
          <input id="couple-settings-titulo" type="text" className="input" placeholder="Dois Caminhos, Um Destino" value={inv.coupleTitle || ""} onChange={(e) => updateInv({ coupleTitle: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="couple-settings-subtitulo" className="label">Subtítulo</label>
          <input id="couple-settings-subtitulo" type="text" className="input" placeholder="Onde o amor se une para sempre" value={inv.coupleSubtitle || ""} onChange={(e) => updateInv({ coupleSubtitle: e.target.value })} />
        </div>
      </div>
    </SettingsSection>
  );
}
