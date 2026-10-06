"use client";
import React from "react";
import { Music, Loader2, Trash2, Check } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import LyricsEditor from "../LyricsEditor";
import { uploadLabel } from "./uploadLabel";

/** Background music (or none), and its lyrics. */
export default function MusicSettings() {
  const { inv, updateInv, uploading, uploadProgress, uploadFileIndex, uploadTotalFiles, handleAudioUpload } = useSettingsContext();
  if (!inv) return null;
  const getUploadLabel = (field: string) => uploadLabel(field, uploadProgress, uploadFileIndex, uploadTotalFiles);
  return (
    <SettingsSection id="music" icon={<Music size={18} />} title="Música de fundo" summary={inv.musicUrl === "none" ? "Sem música" : inv.musicUrl ? `Música carregada${inv.lyrics?.length ? " · com letra" : ""}` : "Ainda sem música."}>
      <div>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 500 }}>
          <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
            <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "0.75rem", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {uploading === "musicUrl" ? (
                <Loader2 className="spin" size={20} color="hsl(var(--p))" />
              ) : (
                <Music size={20} color={inv.musicUrl && inv.musicUrl !== "none" ? "hsl(var(--p))" : "hsl(var(--fg2))"} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem" }}>
                {inv.musicUrl === "none" ? (
                  "✓ Opção: Sem música"
                ) : inv.musicUrl ? (
                  "Música carregada"
                ) : uploading === "musicUrl" ? (
                  getUploadLabel("musicUrl")
                ) : (
                  "Escolher arquivo MP3"
                )}
              </div>
              <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {inv.musicUrl === "none" ? (
                  "Definido como sem trilha sonora"
                ) : inv.musicUrl ? (
                  "Música de fundo ativa"
                ) : (
                  "Formatos aceites: .mp3, .wav"
                )}
              </div>
            </div>
            {inv.musicUrl && (
              <button type="button" onClick={() => updateInv({ musicUrl: "" })} style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "none", border: "none", color: "hsl(var(--error))", cursor: "pointer", zIndex: 10 }}>
                <Trash2 size={18} />
              </button>
            )}
            {!inv.musicUrl && !uploading && (
              <input type="file" accept="audio/*" onChange={e => handleAudioUpload(e, "musicUrl")}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
            )}
          </div>

          {inv.musicUrl !== "none" ? (
            <button
              type="button"
              onClick={() => updateInv({ musicUrl: "none" })}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "none",
                border: "none",
                color: "hsl(var(--fg2))",
                fontSize: "0.85rem",
                cursor: "pointer",
                fontWeight: 600,
                padding: "0.25rem 0.5rem",
                alignSelf: "flex-start"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "4px", border: "2px solid hsl(var(--border))", display: "flex", alignItems: "center", justifyContent: "center" }} />
              Prefiro não ter música no meu convite
            </button>
          ) : (
            <button
              type="button"
              onClick={() => updateInv({ musicUrl: "" })}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "none",
                border: "none",
                color: "hsl(var(--p))",
                fontSize: "0.85rem",
                cursor: "pointer",
                fontWeight: 700,
                padding: "0.25rem 0.5rem",
                alignSelf: "flex-start"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "4px", background: "hsl(var(--p))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Check size={10} color="white" />
              </div>
              Prefiro não ter música no meu convite
            </button>
          )}
        </div>

        {inv.musicUrl && inv.musicUrl !== "none" && (
          <div style={{ marginTop: "1.5rem", paddingTop: "1.5rem", borderTop: "1px solid hsl(var(--border))" }}>
            <label className="label" style={{ marginBottom: "0.75rem", display: "block" }}>Letra da Música (Português & Inglês)</label>
            <LyricsEditor
              invitationId={inv.id}
              musicUrl={inv.musicUrl}
              lyrics={inv.lyrics || []}
              onChange={next => updateInv({ lyrics: next })}
            />
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
