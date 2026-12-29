"use client";
import React from "react";
import { Video } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import { invitationType, videoTitle } from "@/lib/invitation-types";
import SettingsSection from "../SettingsSection";

export default function VideoSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  return (
    <SettingsSection
      id="video" icon={<Video size={18} />} title={videoTitle(invitationType(inv))} fillWhenAsked previewTarget="video"
      summary={inv.videoUrl ? inv.videoUrl : "Um vídeo do YouTube, Vimeo ou link direto."}
      enabled={!!inv.showVideo} onToggle={(v) => updateInv(v ? { showVideo: true } : { showVideo: false, videoUrl: undefined })}
    >
      <div className="field">
        <label htmlFor="video-settings-link-do-video" className="label">Link do vídeo</label>
        <input id="video-settings-link-do-video" type="text" className="input" placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..." value={inv.videoUrl || ""} onChange={(e) => updateInv({ videoUrl: e.target.value })} />
        <p className="settings-hint">Aceita links do YouTube, Vimeo ou um link direto para um ficheiro de vídeo.</p>
      </div>
    </SettingsSection>
  );
}
