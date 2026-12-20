"use client";
import { Loader2, Music, Trash2 } from "lucide-react";
import type { WizardUploadState } from "@/hooks/onboarding/useWizardUploads";

interface MusicPickerProps {
  musicUrl: string;
  upload: WizardUploadState;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}

/** The optional background music: pick an audio file, see it uploading, remove it. */
export default function MusicPicker({ musicUrl, upload, onUpload, onRemove }: MusicPickerProps) {
  const { uploading, progress: uploadProgress } = upload;
  return (
    <div style={{ marginTop: "2rem" }}>
      <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))", marginBottom: "0.85rem" }}>Música de Fundo (opcional)</h4>
      <div style={{ position: "relative", width: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
          <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "0.75rem", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {uploading === "music" ? <Loader2 className="anim-spin" size={20} color="hsl(var(--p))" /> : <Music size={20} color={musicUrl ? "hsl(var(--p))" : "hsl(var(--fg2))"} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem" }}>{musicUrl ? "Música carregada" : uploading === "music" ? (uploadProgress !== null ? `Carregando... (${uploadProgress}%)` : "Carregando...") : "Escolher arquivo MP3"}</div>
            <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{musicUrl ? "Música de fundo activa" : "Formatos aceites: .mp3, .wav"}</div>
          </div>
          {musicUrl && <button onClick={onRemove} style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "none", border: "none", color: "hsl(var(--error))", cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}><Trash2 size={18} /></button>}
        </div>
        {!musicUrl && !uploading && <input type="file" accept="audio/*" onChange={onUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />}
      </div>
    </div>
  );
}
