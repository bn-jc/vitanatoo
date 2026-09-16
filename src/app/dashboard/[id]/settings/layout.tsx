"use client";
import React, { createContext, useContext, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { validateName } from "@/lib/validation";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import ImageCropModal from "@/components/dashboard/settings/ImageCropModal";
import MobilePreviewDrawer from "@/components/dashboard/settings/MobilePreviewDrawer";
import { useImageUpload } from "@/hooks/settings/useImageUpload";
import { useInvitationSettings } from "@/hooks/settings/useInvitationSettings";
import SettingsHeader from "@/components/dashboard/settings/SettingsHeader";
import SettingsTabs from "@/components/dashboard/settings/SettingsTabs";
import InvitePreviewPanel from "@/components/dashboard/settings/InvitePreviewPanel";

interface SettingsContextType {
  inv: Invitation | null;
  setInv: React.Dispatch<React.SetStateAction<Invitation | null>>;
  updateInv: (updates: Partial<Invitation>) => void;
  loading: boolean;
  saveMsg: boolean;
  setSaveMsg: React.Dispatch<React.SetStateAction<boolean>>;
  uploading: string | null;
  setUploading: React.Dispatch<React.SetStateAction<string | null>>;
  uploadProgress: number | null;
  setUploadProgress: React.Dispatch<React.SetStateAction<number | null>>;
  uploadFileIndex: number;
  setUploadFileIndex: React.Dispatch<React.SetStateAction<number>>;
  uploadTotalFiles: number;
  setUploadTotalFiles: React.Dispatch<React.SetStateAction<number>>;
  confirmModal: ConfirmModalState | null;
  setConfirmModal: React.Dispatch<React.SetStateAction<ConfirmModalState | null>>;
  messages: GuestMessage[];
  setMessages: React.Dispatch<React.SetStateAction<GuestMessage[]>>;

  // Cropping states
  cropImageSrc: string | null;
  setCropImageSrc: React.Dispatch<React.SetStateAction<string | null>>;
  cropOriginalFile: File | null;
  setCropOriginalFile: React.Dispatch<React.SetStateAction<File | null>>;
  cropField: string | null;
  setCropField: React.Dispatch<React.SetStateAction<string | null>>;
  cropScale: number;
  setCropScale: React.Dispatch<React.SetStateAction<number>>;
  cropOffset: { x: number; y: number };
  setCropOffset: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  isDragging: boolean;
  setIsDragging: React.Dispatch<React.SetStateAction<boolean>>;
  dragStart: { x: number; y: number };
  setDragStart: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;

  // Actions
  handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>, field: string) => void;
  handleAudioUpload: (e: React.ChangeEvent<HTMLInputElement>, field: string) => Promise<void>;
  uploadWithProgress: (file: File) => Promise<any>;
  removeGalleryImage: (idx: number) => void;
  updateGalleryCaption: (idx: number, caption: string) => void;
  handleCropAndUpload: () => Promise<void>;
  handleStart: (clientX: number, clientY: number) => void;
  handleMove: (clientX: number, clientY: number) => void;
  handleEnd: () => void;
  validateName: (name: string, isRequired?: boolean) => string | null;

  // Validation errors
  brideNameError: string | null;
  groomNameError: string | null;
  brideMotherError: string | null;
  brideFatherError: string | null;
  groomMotherError: string | null;
  groomFatherError: string | null;

  showPreview: boolean;
  setShowPreview: React.Dispatch<React.SetStateAction<boolean>>;
  showMobileDrawer: boolean;
  setShowMobileDrawer: React.Dispatch<React.SetStateAction<boolean>>;
  isDirty: boolean;
  autoSaveStatus: "idle" | "saving" | "saved" | "error";
  handleSave: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export function useSettingsContext() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettingsContext must be used within a SettingsProvider");
  }
  return context;
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { success, error } = useToast();

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [showPreview, setShowPreview] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("settingsShowPreview") !== "false";
    }
    return true;
  });

  const {
    inv, setInv, updateInv, loading, saveMsg, setSaveMsg,
    messages, setMessages, isDirty, autoSaveStatus, handleSave,
  } = useInvitationSettings({ id: id as string | undefined, router, onSaveSuccess: success, onSaveError: error });

  const {
    uploading, setUploading,
    uploadProgress, setUploadProgress,
    uploadFileIndex, setUploadFileIndex,
    uploadTotalFiles, setUploadTotalFiles,
    cropImageSrc, setCropImageSrc,
    cropOriginalFile, setCropOriginalFile,
    cropField, setCropField,
    cropScale, setCropScale,
    cropOffset, setCropOffset,
    isDragging, setIsDragging,
    dragStart, setDragStart,
    handleFileSelect,
    uploadWithProgress,
    handleAudioUpload,
    removeGalleryImage,
    updateGalleryCaption,
    handleCropAndUpload,
    handleStart,
    handleMove,
    handleEnd,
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

  return (
    <SettingsContext.Provider value={{
      inv, setInv, updateInv, loading, saveMsg, setSaveMsg,
      uploading, setUploading, uploadProgress, setUploadProgress,
      uploadFileIndex, setUploadFileIndex, uploadTotalFiles, setUploadTotalFiles,
      confirmModal, setConfirmModal, messages, setMessages,
      cropImageSrc, setCropImageSrc, cropOriginalFile, setCropOriginalFile,
      cropField, setCropField, cropScale, setCropScale, cropOffset, setCropOffset,
      isDragging, setIsDragging, dragStart, setDragStart,
      handleFileSelect, handleAudioUpload, uploadWithProgress, removeGalleryImage, updateGalleryCaption,
      handleCropAndUpload, handleStart, handleMove, handleEnd, validateName,
      brideNameError, groomNameError, brideMotherError, brideFatherError, groomMotherError, groomFatherError,
      showPreview, setShowPreview, showMobileDrawer, setShowMobileDrawer, isDirty, autoSaveStatus, handleSave
    }}>
      <div className={!showPreview ? "preview-collapsed" : ""} style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
        <div className="mesh-bg" />
        <SettingsHeader />
        <main className="dash-main" style={{ maxWidth: "1280px" }}>
          <SettingsTabs />
          <div className="settings-layout-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "2rem" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {children}
            </div>
            <InvitePreviewPanel />
          </div>
        </main>
      </div>

      {/* Dynamic confirmation modal */}
      <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />

      {/* Client-Side Image Crop Modal */}
      <ImageCropModal
        cropImageSrc={cropImageSrc}
        cropField={cropField}
        cropOriginalFile={cropOriginalFile}
        cropScale={cropScale}
        setCropScale={setCropScale}
        cropOffset={cropOffset}
        isDragging={isDragging}
        photoShape={inv?.photoShape}
        handleStart={handleStart}
        handleMove={handleMove}
        handleEnd={handleEnd}
        handleCropAndUpload={handleCropAndUpload}
        onClose={() => {
          setCropImageSrc(null);
          setCropOriginalFile(null);
          setCropField(null);
        }}
      />
      {/* Mobile Preview Drawer Overlay */}
      {showMobileDrawer && (
        <MobilePreviewDrawer inv={inv} onClose={() => setShowMobileDrawer(false)} />
      )}
    </SettingsContext.Provider>
  );
}
