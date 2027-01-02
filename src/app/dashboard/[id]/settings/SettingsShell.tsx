"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { validateName } from "@/lib/validation";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import ImageCropModal from "@/components/dashboard/settings/ImageCropModal";
import MobilePreviewDrawer from "@/components/dashboard/settings/MobilePreviewDrawer";
import { useImageUpload } from "@/hooks/settings/useImageUpload";
import { useSettingsInvitation } from "@/hooks/settings/useSettingsInvitation";
import { useSettingsAutosave, invitationNameProblems } from "@/hooks/settings/useSettingsAutosave";
import SettingsHeader from "@/components/dashboard/settings/SettingsHeader";
import EssentialsNext from "@/components/dashboard/settings/EssentialsNext";
import SettingsTabs from "@/components/dashboard/settings/SettingsTabs";
import InvitePreviewPanel from "@/components/dashboard/settings/InvitePreviewPanel";
import { SettingsContext } from "./SettingsContext";

/** Everything the settings pages share: the invitation being edited, its auto-save, the preview and the dialogs. */
export default function SettingsShell({ children }: { children: React.ReactNode }) {
  const { success, error } = useToast();

  const { inv, setInv, updateInv, messages, setMessages, isDirty, markClean } = useSettingsInvitation();
  const { loading, saveMsg, setSaveMsg, autoSaveStatus, handleSave } = useSettingsAutosave({
    inv, isDirty, markClean, onSuccess: success, onError: error,
  });

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);

  // Closing or reloading the tab with changes not yet saved (the auto-save
  // waits 1.5s, and skips while a name is invalid) asks first.
  const hasUnsavedChanges = isDirty || loading || autoSaveStatus === "saving";
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedChanges]);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [showPreview, setShowPreview] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("settingsShowPreview") !== "false";
    }
    return true;
  });

  const {
    uploading, setUploading,
    uploadProgress, setUploadProgress,
    uploadFileIndex, setUploadFileIndex,
    uploadTotalFiles, setUploadTotalFiles,
    crop, moveCrop, closeCrop, saveCrop,
    handleFileSelect,
    handleAudioUpload,
    removeGalleryImage,
    updateGalleryCaption,
  } = useImageUpload({ inv, updateInv, onSuccess: success, onError: error, setConfirmModal });

  if (!inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  const brideNameError = validateName(inv.brideName || "", true);
  const groomNameError = validateName(inv.groomName || "", true);
  const brideMotherError = inv.brideMother ? validateName(inv.brideMother) : null;
  const brideFatherError = inv.brideFather ? validateName(inv.brideFather) : null;
  const groomMotherError = inv.groomMother ? validateName(inv.groomMother) : null;
  const groomFatherError = inv.groomFather ? validateName(inv.groomFather) : null;
  const saveProblems = invitationNameProblems(inv);

  return (
    <SettingsContext.Provider value={{
      inv, setInv, updateInv, loading, saveMsg, setSaveMsg,
      uploading, setUploading, uploadProgress, setUploadProgress,
      uploadFileIndex, setUploadFileIndex, uploadTotalFiles, setUploadTotalFiles,
      confirmModal, setConfirmModal, messages, setMessages,
      handleFileSelect, handleAudioUpload, removeGalleryImage, updateGalleryCaption,
      validateName,
      brideNameError, groomNameError, brideMotherError, brideFatherError, groomMotherError, groomFatherError,
      showPreview, setShowPreview, showMobileDrawer, setShowMobileDrawer, isDirty, autoSaveStatus, handleSave, saveProblems
    }}>
      <div className={!showPreview ? "preview-collapsed" : ""} style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
        <div className="mesh-bg" />
        <SettingsHeader />
        <main className="dash-main" style={{ maxWidth: "1280px" }}>
          <SettingsTabs />
          <div className="settings-layout-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "2rem" }}>
            {/* minWidth: 0 lets this grid item shrink with its column on phones. */}
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem", minWidth: 0 }}>
              {children}
              <EssentialsNext />
            </div>
            <InvitePreviewPanel />
          </div>
        </main>
      </div>

      {/* Dynamic confirmation modal */}
      <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />

      {crop && (
        <ImageCropModal crop={crop} photoShape={inv.photoShape} uploading={uploading === crop.field} progress={uploadProgress}
          onMove={moveCrop} onSave={saveCrop} onClose={closeCrop} />
      )}
      {/* Mobile Preview Drawer Overlay */}
      <MobilePreviewDrawer
        show={showMobileDrawer}
        onClose={() => setShowMobileDrawer(false)}
        previewPath={inv ? invitePreviewPath(inv) : null}
      />
    </SettingsContext.Provider>
  );
}
