"use client";
import React from "react";
import { useSettingsContext } from "../SettingsContext";
import { isBirthday } from "@/lib/invitation-types";
import ParentsSettings from "@/components/dashboard/settings/sections/ParentsSettings";
import CountdownSettings from "@/components/dashboard/settings/sections/CountdownSettings";
import CoupleSettings from "@/components/dashboard/settings/sections/CoupleSettings";
import StorySettings from "@/components/dashboard/settings/sections/StorySettings";
import ProgramSettings from "@/components/dashboard/settings/sections/ProgramSettings";
import DressCodeSettings from "@/components/dashboard/settings/sections/DressCodeSettings";
import GallerySettings from "@/components/dashboard/settings/sections/GallerySettings";
import VideoSettings from "@/components/dashboard/settings/sections/VideoSettings";
import RsvpSettings from "@/components/dashboard/settings/sections/RsvpSettings";
import GuestbookSettings from "@/components/dashboard/settings/sections/GuestbookSettings";
import RegistrySettings from "@/components/dashboard/settings/sections/RegistrySettings";
import SeatingSettings from "@/components/dashboard/settings/sections/SeatingSettings";
import CoupleNoteSettings from "@/components/dashboard/settings/sections/CoupleNoteSettings";
import ClosingPhotoSettings from "@/components/dashboard/settings/sections/ClosingPhotoSettings";

/**
 * Settings > Secções: one card per part of the invitation, in the order
 * guests see them. Each card holds that part's switch, content and heading,
 * so there's one place to change anything about it. Only the parts this type of
 * event has: the couple is a wedding's.
 */
export default function SettingsSectionsPage() {
  const { inv } = useSettingsContext();
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <p className="settings-hint" style={{ margin: "0 0.25rem", fontSize: "0.85rem" }}>
        As partes do convite, pela ordem em que os convidados as veem. Ligue ou desligue cada uma, e toque para a editar.
      </p>
      <ParentsSettings />
      <CountdownSettings />
      {!isBirthday(inv) && <CoupleSettings />}
      <StorySettings />
      <ProgramSettings />
      <DressCodeSettings />
      <GallerySettings />
      <VideoSettings />
      <RsvpSettings />
      <GuestbookSettings />
      <RegistrySettings />
      <CoupleNoteSettings />
      <ClosingPhotoSettings />
      <SeatingSettings />
    </div>
  );
}
