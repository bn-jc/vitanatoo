"use client";
import React from "react";
import { History } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import { uploadLabel } from "./uploadLabel";
import CoverFocusPicker from "../CoverFocusPicker";
import { storyPhotoFocus } from "@/lib/cover-focus";
import RichTextArea from "@/components/ui/RichTextArea";
import { inviteTextColours } from "../inviteTextColours";

/** The shapes the story photo's box (invite.css .story-img) takes: a little
 * taller than wide beside the text (computers), 4:3 above it (phones and
 * tablets). */
const STORY_PREVIEWS = [
  { label: "Computador", width: 56, height: 64 },
  { label: "Telemóvel", width: 85, height: 64 },
];

/** "Nossa História": heading, the text (bold/italic/alignment) and its photo. */
export default function StorySettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect } = useSettingsContext();
  if (!inv) return null;

  const words = (inv.storyContent || "").trim().split(/\s+/).filter(Boolean).length;

  return (
    <SettingsSection
      id="story" icon={<History size={18} />} title="Nossa História" previewTarget="story"
      summary={words ? `${words} palavras${inv.storyImage ? " e uma foto" : ""}` : "Contem como tudo começou."}
      enabled={!!inv.showStory} onToggle={(v) => updateInv({ showStory: v })}
    >
      <SectionHeadingField value={inv.storyTitle} placeholder="Nossa História" onChange={(v) => updateInv({ storyTitle: v })} />
      <div className="field">
        <label htmlFor="story-settings-text" className="label">O vosso texto</label>
        <RichTextArea colors={inviteTextColours(inv)} id="story-settings-text" align className="input" rows={6} style={{ borderRadius: "1rem" }} value={inv.storyContent || ""} onChange={(v) => updateInv({ storyContent: v })} />
        <p className="settings-hint">Selecione um trecho e use Negrito/Itálico. Cada parágrafo pode ser alinhado com o cursor nele.</p>
      </div>
      <div className="field">
        <label className="label">Foto da história</label>
        <div style={{ maxWidth: 300 }}>
          <PhotoUploadTile
            field="storyImage" imageUrl={inv.storyImage} uploading={uploading}
            uploadLabel={uploadLabel("storyImage", uploadProgress, uploadFileIndex, uploadTotalFiles)}
            height="140px" changeLabel="Alterar Imagem" onFileSelect={handleFileSelect}
          />
        </div>
      </div>
      {inv.storyImage && uploading !== "storyImage" && (
        <CoverFocusPicker
          imageUrl={inv.storyImage}
          focus={storyPhotoFocus(inv)}
          onChange={(storyFocus) => updateInv({ storyFocus })}
          label="Ponto de foco da foto da história"
          hint="Toque na parte da foto que deve ficar sempre à vista. No computador a foto fica ao lado do texto, um pouco mais alta do que larga; no telemóvel e no tablet fica por cima dele, mais larga do que alta."
          previews={STORY_PREVIEWS}
        />
      )}
    </SettingsSection>
  );
}
