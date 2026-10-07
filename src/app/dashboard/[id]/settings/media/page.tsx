"use client";
import React from "react";
import CoverSettings from "@/components/dashboard/settings/sections/CoverSettings";
import FirstPageSettings from "@/components/dashboard/settings/sections/FirstPageSettings";
import InviteImageSettings from "@/components/dashboard/settings/sections/InviteImageSettings";
import StyleSettings from "@/components/dashboard/settings/sections/StyleSettings";
import ColorSettings from "@/components/dashboard/settings/sections/ColorSettings";
import MusicSettings from "@/components/dashboard/settings/sections/MusicSettings";

/** Settings > Capa & Aspeto: what guests see first, and the look of the whole invitation. */
export default function SettingsLookPage() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <h2 className="settings-group-title">O que se vê primeiro</h2>
      <CoverSettings />
      <FirstPageSettings />
      <InviteImageSettings />
      <h2 className="settings-group-title" style={{ marginTop: "1rem" }}>Aspeto</h2>
      <StyleSettings />
      <ColorSettings />
      <MusicSettings />
    </div>
  );
}
