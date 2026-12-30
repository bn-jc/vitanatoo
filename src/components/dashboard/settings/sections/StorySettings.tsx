"use client";
import React from "react";
import { History } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import { uploadLabel } from "./uploadLabel";
import CoverFocusPicker from "../CoverFocusPicker";
import { photoPosition, storyPhotoFocus } from "@/lib/cover-focus";
import { isBirthday } from "@/lib/invitation-types";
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
  const birthday = isBirthday(inv);

  const words = (inv.storyContent || "").trim().split(/\s+/).filter(Boolean).length;

  return (
    <SettingsSection
      id="story" icon={<History size={18} />} title={birthday ? "História" : "Nossa História"} fillWhenAsked previewTarget="story"
      summary={words ? `${words} palavras${inv.storyImage ? " e uma foto" : ""}` : birthday ? "Umas palavras sobre quem faz anos." : "Contem como tudo começou."}
      enabled={!!inv.showStory} onToggle={(v) => updateInv({ showStory: v })}
    >
      <SectionHeadingField value={inv.storyTitle} placeholder={birthday ? "A história" : "Nossa História"} onChange={(v) => updateInv({ storyTitle: v })} />
      <div className="field">
        <label htmlFor="story-settings-text" className="label">{birthday ? "Texto" : "O vosso texto"}</label>
        {!words && !birthday && <p className="settings-hint" style={{ margin: "0 0 0.6rem" }}>Três ou quatro frases chegam. Onde se conheceram? Quem deu o primeiro passo? Como foi o pedido?</p>}
        <RichTextArea colors={inviteTextColours(inv)} id="story-settings-text" align className="input" rows={6} placeholder={birthday ? undefined : "Ex: Conhecemo-nos numa festa de amigos e ficámos a conversar até tarde. Desde então, nunca mais parámos."} style={{ borderRadius: "1rem" }} value={inv.storyContent || ""} onChange={(v) => updateInv({ storyContent: v })} />
        {words > 0 && <p className="settings-hint">Selecione um trecho e use Negrito/Itálico. Cada parágrafo pode ser alinhado com o cursor nele.</p>}
      </div>
      <div className="field">
        <label className="label">Foto da história</label>
        <div style={{ maxWidth: 300 }}>
          <PhotoUploadTile
            field="storyImage" imageUrl={inv.storyImage} position={photoPosition(inv.storyFocus)} uploading={uploading}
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
          label="Posição da foto da história"
          previews={STORY_PREVIEWS}
        />
      )}
    </SettingsSection>
  );
}
