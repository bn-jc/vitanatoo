import { createContext, useContext, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import type { Invitation, Message as GuestMessage } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";

interface SettingsContextType {
  inv: Invitation | null;
  setInv: Dispatch<SetStateAction<Invitation | null>>;
  updateInv: (updates: Partial<Invitation>) => void;
  loading: boolean;
  saveMsg: boolean;
  setSaveMsg: Dispatch<SetStateAction<boolean>>;
  uploading: string | null;
  setUploading: Dispatch<SetStateAction<string | null>>;
  uploadProgress: number | null;
  setUploadProgress: Dispatch<SetStateAction<number | null>>;
  uploadFileIndex: number;
  setUploadFileIndex: Dispatch<SetStateAction<number>>;
  uploadTotalFiles: number;
  setUploadTotalFiles: Dispatch<SetStateAction<number>>;
  confirmModal: ConfirmModalState | null;
  setConfirmModal: Dispatch<SetStateAction<ConfirmModalState | null>>;
  messages: GuestMessage[];
  setMessages: Dispatch<SetStateAction<GuestMessage[]>>;

  // Cropping states
  cropImageSrc: string | null;
  setCropImageSrc: Dispatch<SetStateAction<string | null>>;
  cropOriginalFile: File | null;
  setCropOriginalFile: Dispatch<SetStateAction<File | null>>;
  cropField: string | null;
  setCropField: Dispatch<SetStateAction<string | null>>;
  cropScale: number;
  setCropScale: Dispatch<SetStateAction<number>>;
  cropOffset: { x: number; y: number };
  setCropOffset: Dispatch<SetStateAction<{ x: number; y: number }>>;
  isDragging: boolean;
  setIsDragging: Dispatch<SetStateAction<boolean>>;
  dragStart: { x: number; y: number };
  setDragStart: Dispatch<SetStateAction<{ x: number; y: number }>>;

  // Actions
  handleFileSelect: (e: ChangeEvent<HTMLInputElement>, field: string) => void;
  handleAudioUpload: (e: ChangeEvent<HTMLInputElement>, field: string) => Promise<void>;
  uploadWithProgress: (file: File) => Promise<{ url: string }>;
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
  setShowPreview: Dispatch<SetStateAction<boolean>>;
  showMobileDrawer: boolean;
  setShowMobileDrawer: Dispatch<SetStateAction<boolean>>;
  isDirty: boolean;
  autoSaveStatus: "idle" | "saving" | "saved" | "error";
  /** Saves now; resolves to whether the changes were saved. */
  handleSave: () => Promise<boolean>;
  /** Plain-words problems blocking a save (bad names), empty when there are none. */
  saveProblems: string[];
}

export const SettingsContext = createContext<SettingsContextType | null>(null);

export function useSettingsContext() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettingsContext must be used within a SettingsProvider");
  }
  return context;
}
