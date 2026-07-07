"use client";
import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { useRouter, useParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, Save, Check, Loader2, Smartphone, Trash2, X, Sparkles, ExternalLink as ExtLink, Eye, EyeOff,
  Settings, Palette, Sliders
} from "lucide-react";
import { getInvitation, saveInvitation, getMessages, type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Portal from "@/components/ui/Portal";
import { compressImage } from "@/lib/image";

type Tab = "Detalhes" | "Design" | "Funcionalidades";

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
  confirmModal: {
    show: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null;
  setConfirmModal: React.Dispatch<React.SetStateAction<{
    show: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>>;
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
  const pathname = usePathname();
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
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadFileIndex, setUploadFileIndex] = useState<number>(0);
  const [uploadTotalFiles, setUploadTotalFiles] = useState<number>(0);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);

  // Cropping states
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropOriginalFile, setCropOriginalFile] = useState<File | null>(null);
  const [cropField, setCropField] = useState<string | null>(null);
  const [cropScale, setCropScale] = useState<number>(1);
  const [cropOffset, setCropOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });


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

  // Image upload helpers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    if (field === "gallery") {
      const currentCount = (inv?.galleryImages || []).length;
      // Tier-based gallery limit: tier1=4, tier2=8, tier3=unlimited (ceiling 20)
      const galleryLimit =
        inv?.tier === "tier1" ? 4 :
        inv?.tier === "tier2" ? 8 : 20;
      if (currentCount >= galleryLimit) {
        error(`O seu plano permite no máximo ${galleryLimit} fotos na galeria.`);
        return;
      }
    }

    setCropOriginalFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setCropImageSrc(event.target.result as string);
        setCropField(field);
        setCropScale(1);
        setCropOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  const uploadWithProgress = (file: File): Promise<any> => {
    return new Promise((resolve, reject) => {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload", true);

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText);
              resolve({ url: data.url });
            } catch {
              reject(new Error("Erro ao processar resposta do servidor."));
            }
          } else {
            try {
              const data = JSON.parse(xhr.responseText);
              reject(new Error(data.error || `Upload falhou com status: ${xhr.status}`));
            } catch {
              reject(new Error(`Upload falhou com status: ${xhr.status}`));
            }
          }
        };

        xhr.onerror = () => reject(new Error("Erro de rede durante o upload. Por favor, verifique a sua ligação."));
        xhr.send(formData);
      } catch (err: any) {
        reject(err);
      }
    });
  };

  /**
   * handleAudioUpload — direct upload path for non-image files (audio).
   * Does NOT open the crop modal and does NOT compress the file.
   * For images, always use handleFileSelect instead (opens crop).
   */
  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (!inv) return;
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploading(field);
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(1);
    try {
      const data = await uploadWithProgress(file);
      if (data.url) {
        updateInv({ [field]: data.url });
        success("Upload concluído!");
      }
    } catch (err: any) {
      error(err.message || "Erro ao carregar ficheiro de áudio");
    } finally {
      setUploading(null);
      setUploadProgress(null);
      setUploadFileIndex(0);
      setUploadTotalFiles(0);
    }
  };

  const removeGalleryImage = (idx: number) => {
    if (!inv) return;
    setConfirmModal({
      show: true,
      title: "Remover Foto",
      description: "Tem a certeza que deseja remover esta foto da galeria?",
      onConfirm: () => {
        const newImages = [...inv.galleryImages];
        newImages.splice(idx, 1);
        updateInv({ galleryImages: newImages });
      }
    });
  };

  const handleCropAndUpload = async () => {
    if (!cropImageSrc || !cropField || !cropOriginalFile || !inv) return;

    setUploading(cropField);
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(1);

    const img = new Image();
    img.src = cropImageSrc;
    img.onload = async () => {
      try {
        const canvas = document.createElement("canvas");
        const targetWidth = cropField === "splashImage" ? 1200 : 600;
        const targetHeight = cropField === "splashImage" ? 600 : 600;

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not get 2d canvas context");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        const imgWidth = img.width;
        const imgHeight = img.height;
        const imgAspect = imgWidth / imgHeight;
        const targetAspect = targetWidth / targetHeight;

        let renderWidth = targetWidth;
        let renderHeight = targetHeight;

        if (imgAspect > targetAspect) {
          renderWidth = targetHeight * imgAspect;
        } else {
          renderHeight = targetWidth / imgAspect;
        }

        renderWidth *= cropScale;
        renderHeight *= cropScale;

        const x = (targetWidth - renderWidth) / 2 + cropOffset.x;
        const y = (targetHeight - renderHeight) / 2 + cropOffset.y;

        ctx.drawImage(img, x, y, renderWidth, renderHeight);

        canvas.toBlob(async (blob) => {
          if (!blob) {
            error("Erro ao gerar o recorte.");
            setUploading(null);
            return;
          }

          const croppedFile = new File([blob], cropOriginalFile.name, {
            type: "image/jpeg",
            lastModified: Date.now()
          });

          try {
            const data = await uploadWithProgress(croppedFile);
            if (data.url) {
              if (cropField === "gallery") {
                updateInv({ galleryImages: [...(inv.galleryImages || []), data.url] });
              } else {
                updateInv({ [cropField]: data.url });
              }
              success("Foto recortada e carregada com sucesso!");
            }
          } catch (err: any) {
            error(err.message || "Erro no upload do recorte.");
          } finally {
            setUploading(null);
            setUploadProgress(null);
            setUploadFileIndex(0);
            setUploadTotalFiles(0);
            setCropImageSrc(null);
            setCropOriginalFile(null);
            setCropField(null);
          }
        }, "image/jpeg", 0.85);

      } catch (err: any) {
        error(err.message || "Erro ao processar imagem.");
        setUploading(null);
      }
    };
  };

  const handleStart = (clientX: number, clientY: number) => {
    setIsDragging(true);
    setDragStart({ x: clientX - cropOffset.x, y: clientY - cropOffset.y });
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    setCropOffset({
      x: clientX - dragStart.x,
      y: clientY - dragStart.y
    });
  };

  const handleEnd = () => {
    setIsDragging(false);
  };

  // Shared validation helpers
  const validateName = (name: string, isRequired = false) => {
    if (isRequired && !name.trim()) return "Este campo é obrigatório.";
    if (name && name.trim().length < 2) return "O nome deve ter no mínimo 2 caracteres.";
    return null;
  };

  const validateDate = (dateStr: string) => {
    if (!dateStr) return "A data é obrigatória.";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDate = new Date(dateStr);
    if (eventDate < today) {
      return "A data do evento não pode ser no passado.";
    }
    return null;
  };

  // State update wrapper — tracks dirty state
  const updateInv = (updates: Partial<Invitation>) => {
    setInv(prev => {
      if (!prev) return null;
      const next = { ...prev, ...updates };
      setIsDirty(initialInvRef.current !== JSON.stringify(next));
      return next;
    });
  };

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

  // Determine active tab based on router pathname
  const activeTab: Tab = (() => {
    if (pathname.endsWith("/media")) return "Design";
    if (pathname.endsWith("/sections")) return "Funcionalidades";
    return "Detalhes";
  })();

  const tabRoutes: { name: Tab; path: string; icon: React.ReactNode }[] = [
    { name: "Detalhes", path: `/dashboard/${id}/settings`, icon: <Settings size={16} /> },
    { name: "Design", path: `/dashboard/${id}/settings/media`, icon: <Palette size={16} /> },
    { name: "Funcionalidades", path: `/dashboard/${id}/settings/sections`, icon: <Sliders size={16} /> }
  ];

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
      handleFileSelect, handleAudioUpload, uploadWithProgress, removeGalleryImage,
      handleCropAndUpload, handleStart, handleMove, handleEnd, validateName, validateDate,
      dateError, brideNameError, groomNameError, brideMotherError, brideFatherError, groomMotherError, groomFatherError
    }}>
      <div className={`${!showPreview ? "preview-collapsed" : ""}`} style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
        <div className="mesh-bg" />

        {/* Header */}
        <header className="dash-header">
          <div className="dash-header-inner">
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
                <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
              </Link>
              <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
              <Link href="/dashboard" className="brand hide-mobile">
                <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
                <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
              </Link>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <ThemeToggle />
              <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
              <button
                type="button"
                className="icon-btn hide-mobile"
                title={showPreview ? "Ocultar antevisão" : "Mostrar antevisão"}
                aria-label={showPreview ? "Ocultar antevisão" : "Mostrar antevisão"}
                onClick={() => {
                  const next = !showPreview;
                  setShowPreview(next);
                  localStorage.setItem("settingsShowPreview", String(next));
                }}
              >
                {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <button
                className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
                onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
                <ExtLink size={15} /> <span className="hide-mobile">Ver Convite</span>
              </button>
              <button
                className={`btn btn-primary ${isDirty ? "btn-dirty" : ""}`}
                style={{ padding: "0.5rem 1.5rem", fontSize: "0.875rem", color: "white" }}
                onClick={handleSave}
                disabled={loading || autoSaveStatus === "saving"}
              >
                {autoSaveStatus === "saving" || loading ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span style={{ marginLeft: 6 }}>A guardar...</span>
                  </>
                ) : autoSaveStatus === "saved" || saveMsg ? (
                  <>
                    <Check size={16} />
                    <span style={{ marginLeft: 6 }}>Guardado!</span>
                  </>
                ) : isDirty ? (
                  <>
                    <Save size={16} />
                    <span style={{ marginLeft: 6 }}>Guardar *</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span style={{ marginLeft: 6 }}>Guardado</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="dash-main" style={{ maxWidth: "1280px" }}>

          {/* Segmented Control Tabs Switcher */}
          <div className="segmented-control">
            {tabRoutes.map(tab => (
              <Link
                key={tab.name}
                href={tab.path}
                className={`segmented-item ${activeTab === tab.name ? "active" : ""}`}
              >
                {tab.icon}
                <span>{tab.name}</span>
              </Link>
            ))}
          </div>

          <div className="settings-layout-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "2rem" }}>
            {/* Left Column: Forms */}
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {children}
            </div>

            {/* Right Column: Device Simulator (Sticky) */}
            <div className="simulator-column" style={{ position: "sticky", top: "5.5rem", height: "calc(100vh - 8rem)", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h4 style={{ margin: 0, fontWeight: 700, fontSize: "0.85rem", color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <Smartphone size={14} /> Antevisão do Convite
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
                    if (iframe) iframe.src = iframe.src;
                  }}
                  className="btn btn-ghost"
                  style={{ padding: "0.35rem 0.75rem", fontSize: "0.72rem", borderRadius: "999px", fontWeight: 700 }}
                >
                  Atualizar Preview
                </button>
              </div>

              {/* Mobile Phone Mockup */}
              <div style={{
                flex: 1,
                background: "hsl(var(--card))",
                border: "10px solid #1a1a1a",
                borderRadius: "2rem",
                boxShadow: "0 20px 40px -10px rgba(0,0,0,0.5), 0 0 0 1px hsl(var(--border))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                position: "relative",
                minHeight: "450px",
                maxHeight: "680px",
                aspectRatio: "9/18"
              }}>
                {/* Speaker Notch */}
                <div style={{
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "90px",
                  height: "14px",
                  background: "#1a1a1a",
                  borderBottomLeftRadius: "0.75rem",
                  borderBottomRightRadius: "0.75rem",
                  zIndex: 10,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.25rem"
                }}>
                  <div style={{ width: "24px", height: "2px", background: "#333", borderRadius: "1px" }} />
                  <div style={{ width: "4px", height: "4px", background: "#222", borderRadius: "50%" }} />
                </div>

                {/* Iframe */}
                <iframe
                  id="preview-iframe"
                  src={`/invite/${inv.id}`}
                  style={{
                    width: "100%",
                    height: "100%",
                    border: "none",
                    background: "hsl(var(--bg))"
                  }}
                />
              </div>
            </div>
          </div>
        </main>

        {/* Dynamic confirmation modal */}
        {confirmModal && confirmModal.show && (
          <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
            <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
              <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
                <Trash2 size={24} color="hsl(0 80% 60%)" />
              </div>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
                {confirmModal.title}
              </h3>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
                {confirmModal.description}
              </p>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmModal(null)}>
                  Cancelar
                </button>
                <button
                  style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white", transition: "opacity 0.2s" }}
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(null);
                  }}>
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Client-Side Image Crop Modal */}
        {cropImageSrc && cropField && (
          <div style={{ position: "fixed", inset: 0, zIndex: 450, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(10px)" }}>
            <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 480, width: "100%" }}>
              
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                <div>
                  <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700 }}>Ajustar Imagem</h3>
                  <p style={{ color: "hsl(var(--fg2))", fontSize: "0.78rem", margin: 0 }}>Arraste para mover e use o slider para ampliar</p>
                </div>
                <button 
                  type="button" 
                  onClick={() => {
                    setCropImageSrc(null);
                    setCropOriginalFile(null);
                    setCropField(null);
                  }} 
                  className="btn btn-ghost" 
                  style={{ padding: "0.5rem" }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Viewport crop box */}
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", marginBottom: "1.5rem" }}>
                <div 
                  onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
                  onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
                  onMouseUp={handleEnd}
                  onMouseLeave={handleEnd}
                  onTouchStart={(e) => {
                    const touch = e.touches[0];
                    if (touch) handleStart(touch.clientX, touch.clientY);
                  }}
                  onTouchMove={(e) => {
                    const touch = e.touches[0];
                    if (touch) handleMove(touch.clientX, touch.clientY);
                  }}
                  onTouchEnd={handleEnd}
                  style={{
                    width: "320px",
                    height: cropField === "splashImage" ? "160px" : "320px",
                    background: "#000",
                    borderRadius: "1rem",
                    overflow: "hidden",
                    position: "relative",
                    cursor: isDragging ? "grabbing" : "grab",
                    userSelect: "none",
                    border: "1px solid hsl(var(--border))"
                  }}
                >
                  {/* Image */}
                  <img 
                    src={cropImageSrc} 
                    draggable={false}
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "50%",
                      transform: `translate(-50%, -50%) translate(${cropOffset.x}px, ${cropOffset.y}px) scale(${cropScale})`,
                      transformOrigin: "center center",
                      maxHeight: "100%",
                      maxWidth: "100%",
                      objectFit: "contain",
                      pointerEvents: "none"
                    }} 
                  />

                  {/* Crop shape mask guide overlay */}
                  <div style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    ...(() => {
                      if (cropField === "splashImage") {
                        return { border: "2px dashed hsl(var(--p))" };
                      }
                      switch (inv?.photoShape) {
                        case "circle":
                          return { borderRadius: "50%", border: "2px dashed hsl(var(--p))" };
                        case "arch":
                          return { borderTopLeftRadius: "5rem", borderTopRightRadius: "5rem", border: "2px dashed hsl(var(--p))" };
                        case "squircle":
                          return { borderRadius: "2rem", border: "2px dashed hsl(var(--p))" };
                        case "polaroid":
                          return { border: "2px dashed hsl(var(--p))", borderBottomWidth: "24px" };
                        case "diamond":
                          return { border: "2px dashed hsl(var(--p))", transform: "scale(0.707) rotate(45deg)" };
                        default:
                          return { border: "2px dashed hsl(var(--p))" };
                      }
                    })()
                  }} />
                </div>
              </div>

              {/* Slider zoom */}
              <div className="field" style={{ marginBottom: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="label">Zoom / Ampliação</span>
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(var(--p))" }}>{cropScale.toFixed(1)}x</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="3" 
                  step="0.05" 
                  value={cropScale} 
                  onChange={(e) => setCropScale(parseFloat(e.target.value))} 
                  style={{ width: "100%", accentColor: "hsl(var(--p))", cursor: "pointer" }}
                />
              </div>

              {/* Compression preview info */}
              {(() => {
                const originalSizeMB = cropOriginalFile ? (cropOriginalFile.size / (1024 * 1024)).toFixed(2) : "0";
                const targetSizeKB = cropField === "splashImage" ? 220 : 120;
                const originalSizeKB = cropOriginalFile ? (cropOriginalFile.size / 1024).toFixed(0) : "0";
                const compressionRatio = cropOriginalFile ? Math.max(10, Math.round((1 - (targetSizeKB / parseFloat(originalSizeKB))) * 100)) : 95;

                return (
                  <div style={{ background: "hsl(var(--bg2))", padding: "1rem 1.25rem", borderRadius: "1rem", border: "1px solid hsl(var(--border))", marginBottom: "2rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.4rem", color: "hsl(var(--fg2))" }}>
                      <span>Tamanho original da foto:</span>
                      <strong>{originalSizeMB} MB</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.4rem", color: "hsl(145 60% 50%)" }}>
                      <span>Tamanho recortado &amp; otimizado:</span>
                      <strong>~{targetSizeKB} KB</strong>
                    </div>
                    <div style={{ height: 4, background: "hsl(var(--border))", borderRadius: 2, overflow: "hidden", margin: "0.5rem 0" }}>
                      <div style={{ height: "100%", width: `${compressionRatio}%`, background: "hsl(145 60% 50%)" }} />
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", textAlign: "right" }}>
                      Poupança estimada de <strong>{compressionRatio}%</strong> no carregamento!
                    </div>
                  </div>
                );
              })()}

              {/* Action buttons */}
              <div style={{ display: "flex", gap: "1rem" }}>
                <button 
                  type="button"
                  className="btn btn-ghost" 
                  style={{ flex: 1 }} 
                  onClick={() => {
                    setCropImageSrc(null);
                    setCropOriginalFile(null);
                    setCropField(null);
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, color: "white" }}
                  onClick={handleCropAndUpload}
                >
                  Cortar &amp; Carregar
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Mobile Floating Preview Button */}
        <Portal>
          <button
            onClick={() => setShowMobileDrawer(true)}
            className="fab"
            aria-label="Ver Antevisão"
            style={{ color: "white" }}
          >
            <Smartphone size={24} />
          </button>
        </Portal>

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
      </div>
    </SettingsContext.Provider>
  );
}
