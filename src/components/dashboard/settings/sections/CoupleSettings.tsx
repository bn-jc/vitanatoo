"use client";
import React from "react";
import { Heart } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import PhotoShapePicker, { type PhotoShapeId } from "../PhotoShapePicker";
import { getTemplate } from "@/lib/templates";
import { uploadLabel } from "./uploadLabel";

/** "O Casal": the two photos, their shape, and the words of the section where they meet. */
export default function CoupleSettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect } = useSettingsContext();
  if (!inv) return null;
  const tmpl = getTemplate(inv.templateId || "onyx");
  const photos = [inv.brideImage, inv.groomImage].filter(Boolean).length;
  return (
    <SettingsSection
      id="couple" icon={<Heart size={18} />} title="O Casal" previewTarget="couple-intro"
      summary={photos === 2 ? "Fotos dos dois" : photos === 1 ? "Falta uma foto" : "Fotos do casal e a frase onde se encontram."}
    >
      <div className="settings-two-col">
        {(["brideImage", "groomImage"] as const).map((f) => (
          <div key={f} className="field">
            <label className="label">{f === "brideImage" ? "Foto da Noiva" : "Foto do Noivo"}</label>
            <PhotoUploadTile field={f} imageUrl={inv[f]} uploading={uploading} uploadLabel={uploadLabel(f, uploadProgress, uploadFileIndex, uploadTotalFiles)} height="160px" changeLabel="Alterar Foto" onFileSelect={handleFileSelect} />
          </div>
        ))}
      </div>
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
          <label className="label">Título</label>
          <input type="text" className="input" placeholder="Dois Caminhos, Um Destino" value={inv.coupleTitle || ""} onChange={(e) => updateInv({ coupleTitle: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">Subtítulo</label>
          <input type="text" className="input" placeholder="Onde o amor se une para sempre" value={inv.coupleSubtitle || ""} onChange={(e) => updateInv({ coupleSubtitle: e.target.value })} />
        </div>
      </div>
    </SettingsSection>
  );
}
