"use client";
import React, { useRef } from "react";
import { History, Bold, Italic, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection, { SectionHeadingField } from "../SettingsSection";
import PhotoUploadTile from "../PhotoUploadTile";
import { uploadLabel } from "./uploadLabel";
import CoverFocusPicker from "../CoverFocusPicker";
import { storyPhotoFocus } from "@/lib/cover-focus";

/** The shapes the story photo's box (invite.css .story-img) takes: about
 * square or a little taller than wide beside the text, or a wide band across
 * the page when it sits above it, depending on the screen and the template. */
const STORY_PREVIEWS = [
  { label: "Quadrado", width: 64, height: 64 },
  { label: "Vertical", width: 56, height: 64 },
  { label: "Faixa larga", width: 112, height: 64 },
];

/** "Nossa História": heading, the text (bold/italic/alignment) and its photo. */
export default function StorySettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleFileSelect } = useSettingsContext();
  const ref = useRef<HTMLTextAreaElement>(null);
  if (!inv) return null;

  const wrapSelection = (marker: string) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const value = inv.storyContent || "";
    updateInv({ storyContent: value.slice(0, start) + marker + value.slice(start, end) + marker + value.slice(end) });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + marker.length, end + marker.length); });
  };

  const alignLine = (align: "left" | "center" | "right") => {
    const el = ref.current;
    if (!el) return;
    const value = inv.storyContent || "";
    const cursor = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", cursor - 1) + 1;
    const lineEndIdx = value.indexOf("\n", cursor);
    const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
    const line = value.slice(lineStart, lineEnd);
    const stripped = line.replace(/^\[(left|center|right)\]\s*/, "");
    const newLine = align === "left" ? stripped : `[${align}] ${stripped}`;
    updateInv({ storyContent: value.slice(0, lineStart) + newLine + value.slice(lineEnd) });
    requestAnimationFrame(() => { el.focus(); const d = newLine.length - line.length; el.setSelectionRange(cursor + d, cursor + d); });
  };

  const words = (inv.storyContent || "").trim().split(/\s+/).filter(Boolean).length;

  return (
    <SettingsSection
      id="story" icon={<History size={18} />} title="Nossa História" previewTarget="story"
      summary={words ? `${words} palavras${inv.storyImage ? " e uma foto" : ""}` : "Contem como tudo começou."}
      enabled={!!inv.showStory} onToggle={(v) => updateInv({ showStory: v })}
    >
      <SectionHeadingField value={inv.storyTitle} placeholder="Nossa História" onChange={(v) => updateInv({ storyTitle: v })} />
      <div className="field">
        <label className="label">O vosso texto</label>
        <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.5rem" }}>
          <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Negrito" aria-label="Negrito" onClick={() => wrapSelection("**")}><Bold size={14} /></button>
          <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Itálico" aria-label="Itálico" onClick={() => wrapSelection("*")}><Italic size={14} /></button>
          <span style={{ width: 1, background: "hsl(var(--border))", margin: "0 0.15rem" }} />
          <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Alinhar à esquerda" aria-label="Alinhar à esquerda" onClick={() => alignLine("left")}><AlignLeft size={14} /></button>
          <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Centralizar" aria-label="Centralizar" onClick={() => alignLine("center")}><AlignCenter size={14} /></button>
          <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Alinhar à direita" aria-label="Alinhar à direita" onClick={() => alignLine("right")}><AlignRight size={14} /></button>
        </div>
        <textarea ref={ref} className="input" rows={6} style={{ borderRadius: "1rem" }} value={inv.storyContent || ""} onChange={(e) => updateInv({ storyContent: e.target.value })} />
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
          hint="Toque na parte da foto que deve ficar sempre à vista. Conforme o ecrã e o modelo, a foto aparece quadrada, vertical ou numa faixa larga."
          defaultPoint={{ x: 50, y: 50 }}
          previews={STORY_PREVIEWS}
        />
      )}
    </SettingsSection>
  );
}
