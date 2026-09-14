"use client";
import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { Loader2, Smartphone, X } from "lucide-react";
import { getInvitation, saveInvitation, getMessages, type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/users";
import Portal from "@/components/ui/Portal";
import { validateName, validateDate } from "@/lib/validation";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import ImageCropModal from "@/components/dashboard/settings/ImageCropModal";
import { useImageUpload } from "@/hooks/settings/useImageUpload";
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
  validateDate: (dateStr: string) => string | null;

  // Validation errors
  dateError: string | null;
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

  const [inv, setInv] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);
  const initialInvRef = useRef<string | null>(null); // JSON snapshot for dirty detection
  const [isDirty, setIsDirty] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [showPreview, setShowPreview] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("settingsShowPreview") !== "false";
    }
    return true;
  });
  
  // Upload and messaging states
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);


  // Load invitation
  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      if (!id) return;
      const data = await getInvitation(id as string);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      // Ensure arrays exist
      if (!data.galleryImages) data.galleryImages = [];
      if (!data.programItems) data.programItems = [];
      if (!data.registryItems) data.registryItems = [];
      if (!data.registryAccounts) data.registryAccounts = [];

      // Sensible text defaults
      if (!data.splashIntro) data.splashIntro = "Convite de Casamento";
      if (!data.splashButton) data.splashButton = "Abrir Convite";
      if (!data.welcomeText) data.welcomeText = "Convidam vos ao";
      if (!data.eventTitle) data.eventTitle = "Casamento";
      if (!data.parentsText) data.parentsText = "Com a bênção de Deus";
      if (!data.storyTitle) data.storyTitle = "Nossa História";
      if (!data.programTitle) data.programTitle = "Programa do Dia";
      if (!data.galleryTitle) data.galleryTitle = "Galeria de Fotos";
      if (!data.messagesTitle) data.messagesTitle = "Felicitações";
      if (!data.rsvpTitle) data.rsvpTitle = "Confirmar Presença";
      if (!data.seatingTitle) data.seatingTitle = "Mapa de Mesas";
      if (!data.registryTitle) data.registryTitle = "Lista de Presentes";
      if (!data.coupleTitle) data.coupleTitle = "Dois Caminhos, Um Destino";
      if (!data.coupleSubtitle) data.coupleSubtitle = "Onde o amor se une para sempre";

      setInv(data);
      initialInvRef.current = JSON.stringify(data);
      setIsDirty(false);
      const msgs = await getMessages(id as string);
      setMessages(msgs);
    }
    load();
  }, [id, router]);

  // Auto-save logic (1.5s debounce)
  useEffect(() => {
    if (!isDirty || !inv) return;

    const dErr = inv.eventDate ? validateDate(inv.eventDate) : null;
    const bnErr = validateName(inv.brideName || "", true);
    const gnErr = validateName(inv.groomName || "", true);
    const bmErr = inv.brideMother ? validateName(inv.brideMother) : null;
    const bfErr = inv.brideFather ? validateName(inv.brideFather) : null;
    const gmErr = inv.groomMother ? validateName(inv.groomMother) : null;
    const gfErr = inv.groomFather ? validateName(inv.groomFather) : null;

    if (dErr || bnErr || gnErr || bmErr || bfErr || gmErr || gfErr) {
      return;
    }

    const timer = setTimeout(async () => {
      setAutoSaveStatus("saving");
      try {
        await saveInvitation(inv);
        initialInvRef.current = JSON.stringify(inv);
        setIsDirty(false);
        setAutoSaveStatus("saved");
        const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
        if (iframe) iframe.src = iframe.src;
        setTimeout(() => setAutoSaveStatus("idle"), 2000);
      } catch (err) {
        console.error("Auto save failed", err);
        setAutoSaveStatus("error");
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [inv, isDirty]);

  // State update wrapper — tracks dirty state
  const updateInv = (updates: Partial<Invitation>) => {
    setInv(prev => {
      if (!prev) return null;
      const next = { ...prev, ...updates };
      setIsDirty(initialInvRef.current !== JSON.stringify(next));
      return next;
    });
  };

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

  // Save mechanism
  const handleSave = async () => {
    if (!inv) return;

    const dErr = inv.eventDate ? validateDate(inv.eventDate) : null;
    if (dErr) {
      error(`Erro na data do casamento: ${dErr}`);
      return;
    }

    const bnErr = validateName(inv.brideName || "", true);
    const gnErr = validateName(inv.groomName || "", true);
    if (bnErr || gnErr) {
      error(`Erro nos nomes dos noivos: ${[bnErr && `Nome da Noiva: ${bnErr}`, gnErr && `Nome do Noivo: ${gnErr}`].filter(Boolean).join(" · ")}`);
      return;
    }

    const bmErr = inv.brideMother ? validateName(inv.brideMother) : null;
    const bfErr = inv.brideFather ? validateName(inv.brideFather) : null;
    const gmErr = inv.groomMother ? validateName(inv.groomMother) : null;
    const gfErr = inv.groomFather ? validateName(inv.groomFather) : null;

    if (bmErr || bfErr || gmErr || gfErr) {
      error("Erro nos nomes dos pais dos noivos. Todos os nomes preenchidos devem ter pelo menos 2 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const updated = await saveInvitation(inv);
      if (!updated) {
        throw new Error("Não foi possível guardar as alterações. Por favor, tente novamente.");
      }
      success("Alterações guardadas com sucesso!");
      setSaveMsg(true);
      initialInvRef.current = JSON.stringify(inv);
      setIsDirty(false);
      
      const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
      if (iframe) iframe.src = iframe.src;

      setTimeout(() => setSaveMsg(false), 2000);
    } catch (err: any) {
      error(err.message || "Erro ao salvar convite");
    } finally {
      setLoading(false);
    }
  };

  if (!inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  const dateError = inv.eventDate ? validateDate(inv.eventDate) : null;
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
      handleCropAndUpload, handleStart, handleMove, handleEnd, validateName, validateDate,
      dateError, brideNameError, groomNameError, brideMotherError, brideFatherError, groomMotherError, groomFatherError,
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
        <Portal>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowMobileDrawer(false);
              }
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 500,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(8px)",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center"
            }}
          >
            <div
              className="anim-up"
              style={{
                width: "100%",
                maxWidth: "500px",
                height: "90dvh",
                background: "hsl(var(--bg))",
                borderTopLeftRadius: "2rem",
                borderTopRightRadius: "2rem",
                border: "1px solid hsl(var(--border))",
                borderBottom: "none",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow: "0 -10px 40px rgba(0,0,0,0.3)"
              }}
            >
              <div style={{ width: "40px", height: "4px", background: "hsl(var(--border))", borderRadius: "2px", margin: "0.75rem auto 0.25rem auto" }} />

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem 1.5rem 1rem 1.5rem", borderBottom: "1px solid hsl(var(--border)/0.5)" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
                  <Smartphone size={18} /> Antevisão do Convite
                </h3>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    type="button"
                    onClick={() => {
                      const iframe = document.getElementById("mobile-preview-iframe") as HTMLIFrameElement;
                      if (iframe) iframe.src = iframe.src;
                    }}
                    className="btn btn-ghost"
                    style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", fontWeight: 700, borderRadius: "999px" }}
                  >
                    Atualizar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMobileDrawer(false)}
                    className="icon-btn"
                    style={{ width: "32px", height: "32px" }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div style={{ flex: 1, background: "hsl(var(--bg))", position: "relative" }}>
                <iframe
                  id="mobile-preview-iframe"
                  src={`/invite/${inv.id}`}
                  style={{
                    width: "100%",
                    height: "100%",
                    border: "none"
                  }}
                />
              </div>
            </div>
          </div>
        </Portal>
      )}
    </SettingsContext.Provider>
  );
}
