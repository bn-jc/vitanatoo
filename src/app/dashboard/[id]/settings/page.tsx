"use client";
import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, Save, Check, Loader2, Image as ImgIcon, Plus, Trash2, Camera, Smartphone,
  Settings, Clock, Video, BookOpen, Map as MapIcon, History, Layout, Eye, Music, Gift, CreditCard, DollarSign, ExternalLink as ExtLink, Palette, Type, Shield, Sparkles, AlertTriangle, X
} from "lucide-react";
import { getInvitation, saveInvitation, getMessages, updateMessage, deleteMessage, type Invitation, type RegistryItem, type RegistryAccount, type Message as GuestMessage } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";

// Extracted Components
import Toggle from "@/components/ui/Toggle";
import SectionToggle from "@/components/dashboard/SectionToggle";

import { useToast } from "@/components/ui/Toast";

import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { compressImage } from "@/lib/image";

type Tab = "Geral" | "Media" | "Seções" | "Presentes" | "Textos" | "Avançado";

const MOZ_BANKS = ['BIM', 'Standard Bank', 'BCI', 'Socremo', 'FNB', 'Moza Banco', 'Absa', 'Nedbank', 'Access Bank'];

export default function SettingsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { success, error } = useToast();
  const [inv, setInv] = useState<Invitation | null>(null);
  const [customBanks, setCustomBanks] = useState<Record<string, boolean>>({});

  const isReadOnly = false;
  const [activeTab, setActiveTab] = useState<Tab>("Geral");
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams) {
      const tabParam = searchParams.get("tab");
      if (tabParam) {
        const validTabs: Tab[] = ["Geral", "Media", "Seções", "Presentes", "Textos", "Avançado"];
        if (validTabs.includes(tabParam as Tab)) {
          setActiveTab(tabParam as Tab);
        }
      }
    }
  }, [searchParams]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadFileIndex, setUploadFileIndex] = useState<number>(0);
  const [uploadTotalFiles, setUploadTotalFiles] = useState<number>(0);
  const [messages, setMessages] = useState<GuestMessage[]>([]);

  const getUploadLabel = (field: string) => {
    if (uploadProgress === null) return "A carregar...";
    if (field === "gallery" && uploadTotalFiles > 1) {
      return `Carregando foto ${uploadFileIndex} de ${uploadTotalFiles} (${uploadProgress}%)`;
    }
    return `Carregando... ${uploadProgress}%`;
  };
  const [saveMsg, setSaveMsg] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // States for Image Cropping & Compression Preview
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropOriginalFile, setCropOriginalFile] = useState<File | null>(null);
  const [cropField, setCropField] = useState<string | null>(null);
  const [cropScale, setCropScale] = useState<number>(1);
  const [cropOffset, setCropOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    if (field === "gallery") {
      const currentCount = (inv?.galleryImages || []).length;
      if (currentCount >= 4) {
        error("Limite máximo de 4 fotos na galeria atingido.");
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

  const handleCropAndUpload = async () => {
    if (!cropImageSrc || !cropField || !cropOriginalFile) return;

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
                updateInv({ galleryImages: [...(inv?.galleryImages || []), data.url] });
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
      const msgs = await getMessages(id as string);
      setMessages(msgs);
    }
    load();
  }, [id, router]);

  if (!inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  const tmpl = getTemplate(inv.templateId || "onyx");


  const validateName = (name: string, isRequired = false) => {
    if (isRequired && !name.trim()) return "Este campo é obrigatório.";
    if (name && name.trim().length < 2) return "O nome deve ter no mínimo 2 caracteres.";
    return null;
  };

  const validateDate = (dateStr: string) => {
    if (!dateStr) return "A data é obrigatória.";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxAdvance = new Date(today);
    maxAdvance.setDate(maxAdvance.getDate() + 60);
    maxAdvance.setHours(23, 59, 59, 999);

    const eventDate = new Date(dateStr);
    if (eventDate < today) {
      return "A data do evento não pode ser no passado.";
    }
    if (eventDate > maxAdvance) {
      return "A data do evento não pode ser superior a 60 dias de antecedência a partir de hoje.";
    }
    return null;
  };

  const dateError = inv.eventDate ? validateDate(inv.eventDate) : null;
  const brideNameError = validateName(inv.brideName || "", true);
  const groomNameError = validateName(inv.groomName || "", true);
  const brideMotherError = inv.brideMother ? validateName(inv.brideMother) : null;
  const brideFatherError = inv.brideFather ? validateName(inv.brideFather) : null;
  const groomMotherError = inv.groomMother ? validateName(inv.groomMother) : null;
  const groomFatherError = inv.groomFather ? validateName(inv.groomFather) : null;

  const updateInv = (updates: Partial<Invitation>) => {
    setInv(prev => prev ? { ...prev, ...updates } : null);
  };

  const handleSave = async () => {
    if (!inv) return;
    if (isReadOnly) {
      alert("Não é permitido editar o convite quando faltam menos de 60 dias para o evento.");
      return;
    }

    const dErr = inv.eventDate ? validateDate(inv.eventDate) : null;
    if (dErr) {
      alert(`Erro na data do casamento: ${dErr}`);
      return;
    }

    const bnErr = validateName(inv.brideName || "", true);
    const gnErr = validateName(inv.groomName || "", true);
    if (bnErr || gnErr) {
      alert(`Erro nos nomes dos noivos:\n${[bnErr && `- Nome da Noiva: ${bnErr}`, gnErr && `- Nome do Noivo: ${gnErr}`].filter(Boolean).join("\n")}`);
      return;
    }

    const bmErr = inv.brideMother ? validateName(inv.brideMother) : null;
    const bfErr = inv.brideFather ? validateName(inv.brideFather) : null;
    const gmErr = inv.groomMother ? validateName(inv.groomMother) : null;
    const gfErr = inv.groomFather ? validateName(inv.groomFather) : null;

    if (bmErr || bfErr || gmErr || gfErr) {
      alert("Erro nos nomes dos pais dos noivos. Todos os nomes preenchidos devem ter pelo menos 2 caracteres.");
      return;
    }

    setLoading(true);
    try {
      await saveInvitation(inv);
      success("Alterações guardadas com sucesso!");
      setSaveMsg(true);
      
      const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
      if (iframe) iframe.src = iframe.src;

      setTimeout(() => {
        setLoading(false);
        setSaveMsg(false);
      }, 2000);
    } catch (err: any) {
      alert(err.message || "Erro ao salvar convite");
      setLoading(false);
    }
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
            } catch (err) {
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const files = e.target.files; if (!files || files.length === 0) return;

    let filesToUpload = Array.from(files);

    if (field === "gallery") {
      const currentCount = (inv.galleryImages || []).length;
      if (currentCount >= 4) {
        error("Limite máximo de 4 fotos na galeria atingido.");
        return;
      }
      let allowedCount = 4 - currentCount;
      if (filesToUpload.length > allowedCount) {
        alert(`Só é possível carregar até 4 fotos na galeria. Apenas as primeiras ${allowedCount} serão carregadas.`);
        filesToUpload = filesToUpload.slice(0, allowedCount);
      }
    }

    setUploading(field);
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(filesToUpload.length);
    try {
      if (field === "gallery") {
        const newUrls: string[] = [];
        for (let i = 0; i < filesToUpload.length; i++) {
          setUploadFileIndex(i + 1);
          setUploadProgress(0);
          const compressedFile = await compressImage(filesToUpload[i]);
          const data = await uploadWithProgress(compressedFile);
          if (data.url) newUrls.push(data.url);
        }
        updateInv({ galleryImages: [...(inv.galleryImages || []), ...newUrls] });
        success(`${filesToUpload.length} fotos carregadas!`);
      } else {
        const compressedFile = await compressImage(filesToUpload[0]);
        const data = await uploadWithProgress(compressedFile);
        if (data.url) {
          updateInv({ [field]: data.url });
          success("Upload concluído!");
        }
      }
    } catch (err: any) {
      error(err.message || "Erro ao carregar mídia");
    }
    finally {
      setUploading(null);
      setUploadProgress(null);
      setUploadFileIndex(0);
      setUploadTotalFiles(0);
    }
  };

  const removeGalleryImage = (idx: number) => {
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

  const removeVideo = () => {
    setConfirmModal({
      show: true,
      title: "Remover Vídeo",
      description: "Tem a certeza que deseja remover este vídeo?",
      onConfirm: () => {
        updateInv({ coupleVideoUrl: "" });
      }
    });
  };

  const removeProgramItem = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Item do Programa",
      description: "Tem a certeza que deseja remover este item do programa?",
      onConfirm: () => {
        const newItems = inv.programItems.filter((_, idx) => idx !== i);
        updateInv({ programItems: newItems });
      }
    });
  };

  const removeRegistryAccount = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Conta Bancária",
      description: "Tem a certeza que deseja remover esta conta para presentes?",
      onConfirm: () => {
        const next = inv.registryAccounts.filter((_, idx) => idx !== i);
        updateInv({ registryAccounts: next });
      }
    });
  };

  const removeRegistryItem = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Item de Presente",
      description: "Tem a certeza que deseja remover este item da lista de presentes?",
      onConfirm: () => {
        const next = inv.registryItems.filter((_, idx) => idx !== i);
        updateInv({ registryItems: next });
      }
    });
  };

  const handleUnclaimItem = async (i: number) => {
    const item = inv.registryItems[i];
    if (!item) return;
    setConfirmModal({
      show: true,
      title: "Anular Reserva?",
      description: `Tem a certeza que deseja anular a reserva do item "${item.name}"? O item voltará a ficar disponível para outros convidados.`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/invitations/${inv.id}/registry/claim`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ itemId: item.id, action: "unclaim" })
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            error(data.error || "Erro ao anular reserva.");
            return;
          }
          // Update local state to reflect the unclaim
          const next = inv.registryItems.map((it, idx) => {
            if (idx !== i) return it;
            const { claimed, claimedBy, ...rest } = it as any;
            return rest;
          });
          updateInv({ registryItems: next });
          success("Reserva anulada com sucesso!");
        } catch {
          error("Erro ao anular reserva.");
        }
      }
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        .upload-zone:hover .upload-overlay {
          opacity: 1 !important;
        }
        @media (min-width: 1024px) {
          .settings-layout-grid {
            grid-template-columns: 1.15fr 0.85fr !important;
          }
          .simulator-column {
            display: flex !important;
          }
        }
        @media (max-width: 1023px) {
          .settings-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .simulator-column {
            display: none !important;
          }
        }
        @media (max-width: 768px) {
          .settings-tabs-wrapper {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            padding-bottom: 0.5rem !important;
            gap: 0.5rem !important;
            -webkit-overflow-scrolling: touch;
          }
          .settings-tabs-wrapper::-webkit-scrollbar {
            display: none;
          }
          .settings-tabs-wrapper .btn {
            flex-shrink: 0 !important;
            font-size: 0.85rem !important;
            padding: 0.5rem 1rem !important;
          }
          .settings-grid {
            grid-template-columns: 1fr !important;
            gap: 1.25rem !important;
          }
          .auth-card {
            padding: 1.25rem !important;
            border-radius: 1.25rem !important;
          }
          .program-item-grid {
            grid-template-columns: 1fr !important;
            gap: 0.75rem !important;
            position: relative !important;
            padding-bottom: 3rem !important;
          }
          .program-item-delete-btn {
            position: absolute !important;
            bottom: 0.75rem !important;
            right: 0.75rem !important;
          }
          .registry-account-grid {
            grid-template-columns: 1fr !important;
            gap: 0.75rem !important;
            position: relative !important;
            padding-bottom: 3rem !important;
          }
          .registry-account-delete-btn {
            position: absolute !important;
            bottom: 0.75rem !important;
            right: 0.75rem !important;
          }
          .button-options-row {
            flex-wrap: wrap !important;
          }
          .button-options-row .btn {
            flex: 1 1 calc(50% - 0.5rem) !important;
            min-width: 80px !important;
          }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile">
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
              <ExtLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
            <button className="btn btn-primary" style={{ padding: "0.5rem 1.5rem", fontSize: "0.875rem", color: "white" }} onClick={handleSave} disabled={loading || isReadOnly}>
              {saveMsg ? <Check size={16} /> : loading ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
              <span style={{ marginLeft: 6 }}>{saveMsg ? "Guardado!" : "Guardar"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: "1280px" }}>
        {isReadOnly && (
          <div style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            borderRadius: "1rem",
            padding: "1rem 1.25rem",
            marginBottom: "1.5rem",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            color: "rgb(239, 68, 68)"
          }}>
            <AlertTriangle size={20} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>
              Edição Bloqueada: Faltam menos de 60 dias para o evento. Não é possível alterar as configurações do convite.
            </span>
          </div>
        )}

        {/* Tabs */}
        <div className="settings-tabs-wrapper" style={{ display: "flex", gap: "1rem", marginBottom: "2.5rem", flexWrap: "wrap" }}>
          {(["Geral", "Media", "Seções", "Presentes", "Textos", "Avançado"] as Tab[]).map(t => (
            <button key={t} className={`btn ${activeTab === t ? "btn-primary" : "btn-ghost"}`}
              style={{ color: activeTab === t ? "white" : undefined, padding: "0.6rem 1.25rem", borderRadius: "999px" }}
              onClick={() => setActiveTab(t)}>{t}</button>
          ))}
        </div>

        <div className="settings-layout-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2rem" }}>
          {/* Left Column: Forms */}
          <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>

          {/* TAB: GERAL */}
          {activeTab === "Geral" && (
            <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Settings size={18} className="grad" /> Informações Básicas
              </h3>
              <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                <div className="field" style={{ gridColumn: "1/-1" }}>
                  <label className="label">Título do Evento</label>
                  <input type="text" className="input" value={inv.title || ""} onChange={e => updateInv({ title: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">Nome da Noiva</label>
                  <input type="text" className="input" placeholder="Ex: Maria" value={inv.brideName || ""} onChange={e => updateInv({ brideName: e.target.value })} />
                  {brideNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideNameError}</div>}
                </div>
                <div className="field">
                  <label className="label">Nome do Noivo</label>
                  <input type="text" className="input" placeholder="Ex: João" value={inv.groomName || ""} onChange={e => updateInv({ groomName: e.target.value })} />
                  {groomNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomNameError}</div>}
                </div>
                <div className="field" style={{ gridColumn: "1/-1" }}>
                  <label className="label">Template Activo</label>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div style={{ width: 16, height: 16, borderRadius: "50%", background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})` }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{tmpl.name}</div>
                        <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>Estilo: {tmpl.category}</div>
                      </div>
                    </div>
                    <Link href={`/templates?invId=${inv.id}`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "hsl(var(--p))" }}>
                      <Palette size={14} style={{ marginRight: 6 }} /> Alterar Template
                    </Link>
                  </div>
                </div>
                <div className="field">
                  <label className="label">Data do Casamento</label>
                  <input type="date" className="input" value={inv.eventDate?.split('T')[0] || ""} onChange={e => updateInv({ eventDate: e.target.value })} />
                  {dateError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {dateError}</div>}
                </div>
                <div className="field">
                  <label className="label">Prazo Limite de RSVP (Opcional)</label>
                  <input type="date" className="input" value={inv.rsvpDeadlineDate?.split('T')[0] || ""} onChange={e => updateInv({ rsvpDeadlineDate: e.target.value })} />
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem" }}>
                    Após esta data, os convidados não poderão confirmar a presença. Se vazio, o padrão é 7 dias antes do casamento.
                  </p>
                </div>
                <div className="field">
                  <label className="label">Mãe da Noiva</label>
                  <input type="text" className="input" placeholder="Ex: Maria Silva" value={inv.brideMother || ""} onChange={e => updateInv({ brideMother: e.target.value })} />
                  {brideMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideMotherError}</div>}
                </div>
                <div className="field">
                  <label className="label">Pai da Noiva</label>
                  <input type="text" className="input" placeholder="Ex: José Silva" value={inv.brideFather || ""} onChange={e => updateInv({ brideFather: e.target.value })} />
                  {brideFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideFatherError}</div>}
                </div>
                <div className="field">
                  <label className="label">Mãe do Noivo</label>
                  <input type="text" className="input" placeholder="Ex: Ana Santos" value={inv.groomMother || ""} onChange={e => updateInv({ groomMother: e.target.value })} />
                  {groomMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomMotherError}</div>}
                </div>
                <div className="field">
                  <label className="label">Pai do Noivo</label>
                  <input type="text" className="input" placeholder="Ex: António Santos" value={inv.groomFather || ""} onChange={e => updateInv({ groomFather: e.target.value })} />
                  {groomFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomFatherError}</div>}
                </div>
                <div className="field" style={{ gridColumn: "1/-1" }}>
                  <label className="label">Mensagem Principal</label>
                  <textarea className="input" rows={4} style={{ borderRadius: "1rem" }} value={inv.message || ""} onChange={e => updateInv({ message: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          {/* TAB: MEDIA */}
          {activeTab === "Media" && (
            <>
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem" }}>
                  Informações Gerais
                </h3>
                <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                  {(["brideImage", "groomImage"] as const).map(f => (
                    <div key={f} className="field">
                      <label className="label">{f === "brideImage" ? "Foto da Noiva" : "Foto do Noivo"}</label>
                      <div className="upload-zone" style={{ height: "160px" }} onClick={() => (document.getElementById(f) as HTMLInputElement).click()}>
                        {uploading === f ? (
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
                            <Loader2 className="spin" size={24} />
                            <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{getUploadLabel(f)}</span>
                          </div>
                        ) : (
                          <div style={{ position: "relative", width: "100%", height: "100%" }}>
                            <img src={inv[f] || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            <div className="upload-overlay" style={{
                              position: "absolute",
                              inset: 0,
                              background: "rgba(0,0,0,0.45)",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "0.25rem",
                              color: "white",
                              opacity: 0,
                              transition: "opacity 0.2s"
                            }}>
                              <Camera size={20} />
                              <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>Alterar Foto</span>
                            </div>
                            <div style={{
                              position: "absolute",
                              bottom: "0.5rem",
                              left: "50%",
                              transform: "translateX(-50%)",
                              background: "rgba(0,0,0,0.6)",
                              backdropFilter: "blur(4px)",
                              color: "white",
                              padding: "0.25rem 0.6rem",
                              borderRadius: "1rem",
                              fontSize: "0.7rem",
                              fontWeight: 500,
                              display: "flex",
                              alignItems: "center",
                              gap: "0.25rem",
                              pointerEvents: "none"
                            }}>
                              <Camera size={12} />
                              <span>Alterar</span>
                            </div>
                          </div>
                        )}
                        <input id={f} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, f)} />
                      </div>
                    </div>
                  ))}
                  <div className="field" style={{ gridColumn: "1/-1" }}>
                    <label className="label">Formato das Fotos</label>
                    <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                      {[
                        { id: 'arch', label: 'Arco' },
                        { id: 'diamond', label: 'Diamante' },
                        { id: 'circle', label: 'Circular' },
                        { id: 'square', label: 'Quadrado' },
                        { id: 'squircle', label: 'Squircle' },
                        { id: 'polaroid', label: 'Polaroid' },
                        { id: 'heart', label: 'Coração' }
                      ].map(s => (
                        <button
                          key={s.id}
                          onClick={() => updateInv({ photoShape: s.id as any })}
                          className={`btn ${inv.photoShape === s.id ? "btn-primary" : "btn-ghost"}`}
                          style={{ padding: "0.5rem 1.25rem", fontSize: "0.85rem", color: inv.photoShape === s.id ? "white" : undefined }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem" }}>Capa do Convite (Splash)</h3>
                <div style={{ maxWidth: 300 }}>
                  <div className="field">
                    <label className="label">Foto de Abertura</label>
                    <div className="upload-zone" style={{ height: "200px" }} onClick={() => (document.getElementById("splashImage") as HTMLInputElement).click()}>
                      {uploading === "splashImage" ? (
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
                          <Loader2 className="spin" size={24} />
                          <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{getUploadLabel("splashImage")}</span>
                        </div>
                      ) : inv.splashImage ? (
                        <div style={{ position: "relative", width: "100%", height: "100%" }}>
                          <img src={inv.splashImage || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          <div className="upload-overlay" style={{
                            position: "absolute",
                            inset: 0,
                            background: "rgba(0,0,0,0.45)",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "0.25rem",
                            color: "white",
                            opacity: 0,
                            transition: "opacity 0.2s"
                          }}>
                            <Camera size={20} />
                            <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>Alterar Capa</span>
                          </div>
                          <div style={{
                            position: "absolute",
                            bottom: "0.5rem",
                            left: "50%",
                            transform: "translateX(-50%)",
                            background: "rgba(0,0,0,0.6)",
                            backdropFilter: "blur(4px)",
                            color: "white",
                            padding: "0.25rem 0.6rem",
                            borderRadius: "1rem",
                            fontSize: "0.7rem",
                            fontWeight: 500,
                            display: "flex",
                            alignItems: "center",
                            gap: "0.25rem",
                            pointerEvents: "none"
                          }}>
                            <Camera size={12} />
                            <span>Alterar</span>
                          </div>
                        </div>
                      ) : <Plus />}
                       <input id="splashImage" type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, "splashImage")} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem" }}>Música de Fundo</h3>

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
                      <button onClick={() => updateInv({ musicUrl: "" })} style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "none", border: "none", color: "hsl(var(--error))", cursor: "pointer", zIndex: 10 }}>
                        <Trash2 size={18} />
                      </button>
                    )}
                    {!inv.musicUrl && !uploading && (
                      <input type="file" accept="audio/*" onChange={e => handleFileUpload(e, "musicUrl")}
                        style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
                    )}
                  </div>

                  {/* Toggle button for users who prefer no music */}
                  {inv.musicUrl !== "none" ? (
                    <button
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
              </div>

              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                  <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem" }}>Galeria de Fotos</h3>
                  <button className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => (document.getElementById("gal-up") as HTMLInputElement).click()}>
                    {uploading === "gallery" ? <><Loader2 size={14} className="spin" /> <span style={{ marginLeft: 6 }}>{getUploadLabel("gallery")}</span></> : <><Plus size={14} /> Adicionar Foto</>}
                  </button>
                  <input id="gal-up" type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, "gallery")} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "1rem" }}>
                  {inv.galleryImages?.map((url, i) => (
                    <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: "1rem", overflow: "hidden", border: "1px solid hsl(var(--border))" }}>
                      <img src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button onClick={() => removeGalleryImage(i)} style={{ position: "absolute", top: "0.5rem", right: "0.5rem", background: "rgba(0,0,0,0.5)", color: "white", border: "none", borderRadius: "50%", width: "1.5rem", height: "1.5rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {(!inv.galleryImages || inv.galleryImages.length === 0) && (
                    <div style={{ gridColumn: "1/-1", padding: "3rem", textAlign: "center", color: "hsl(var(--fg2))", border: "2px dashed hsl(var(--border))", borderRadius: "1rem" }}>
                      Nenhuma foto na galeria.
                    </div>
                  )}
                </div>
              </div>


              {/* Video upload — disabled until tested
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem" }}>Vídeo do Casal</h3>
                ... (hidden)
              </div>
              */}
            </>
          )}

          {/* TAB: SEÇÕES */}
          {activeTab === "Seções" && (
            <div style={{ display: "grid", gap: "1.5rem" }}>

              {/* Countdown */}
              <SectionToggle
                icon={<Clock size={20} />}
                title="Contagem Decrescente"
                desc="Mostra quanto tempo falta para o grande dia."
                enabled={!!inv.showCountdown}
                onToggle={v => updateInv({ showCountdown: v })}
              />

              {/* Video SectionToggle — disabled until tested
              <SectionToggle
                icon={<Video size={20} />}
                title="Vídeo do Casal"
                desc="Mostra um vídeo especial na sua página."
                enabled={!!inv.showVideo}
                onToggle={v => updateInv({ showVideo: v })}
              />
              */}

              {/* Gallery Section Toggle */}
              <SectionToggle
                icon={<ImgIcon size={20} />}
                title="Galeria de Fotos"
                desc="Exibe a coleção de fotos do casal."
                enabled={!!inv.showGallery}
                onToggle={v => updateInv({ showGallery: v })}
              >
                <div className="field">
                  <label className="label">Estilo da Galeria</label>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    {[
                      { id: 'grid', label: 'Grelha' },
                      { id: 'carousel', label: 'Carrossel' },
                      { id: 'masonry', label: 'Mosaico' },
                      { id: 'stacked', label: 'Polaroid' }
                    ].map(l => (
                      <button
                        key={l.id}
                        className={`btn ${(inv.galleryLayout || 'grid') === l.id ? "btn-primary" : "btn-ghost"}`}
                        style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: (inv.galleryLayout || 'grid') === l.id ? "white" : undefined }}
                        onClick={() => updateInv({ galleryLayout: l.id as any })}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
              </SectionToggle>

              {/* Seating Reveal */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Layout size={20} className="grad" /></div>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>Mapa de Mesas</h4>
                      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Permite que os convidados encontrem o seu lugar.</p>
                    </div>
                  </div>
                  <Toggle enabled={!!inv.showSeating} onToggle={v => updateInv({ showSeating: v })} />
                </div>
                {inv.showSeating && (
                  <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
                    <div className="field">
                      <label className="label">Data de Revelação (Opcional)</label>
                      <input type="date" className="input" value={inv.seatingRevealDate?.split('T')[0] || ""} onChange={e => updateInv({ seatingRevealDate: e.target.value })} />
                      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                        O mapa de mesas só ficará visível para os convidados a partir desta data. Se deixar vazio, ficará visível imediatamente.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Story */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><History size={20} className="grad" /></div>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>Nossa História</h4>
                      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Conte como tudo começou.</p>
                    </div>
                  </div>
                  <Toggle enabled={!!inv.showStory} onToggle={v => updateInv({ showStory: v })} />
                </div>
                {inv.showStory && (
                  <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
                    <div className="field">
                      <label className="label">Título da História</label>
                      <input type="text" className="input" placeholder="Ex: Como nos conhecemos" value={inv.storyTitle || ""} onChange={e => updateInv({ storyTitle: e.target.value })} />
                    </div>
                    <div className="field">
                      <label className="label">Conteúdo</label>
                      <textarea className="input" rows={6} style={{ borderRadius: "1rem" }} value={inv.storyContent || ""} onChange={e => updateInv({ storyContent: e.target.value })} />
                    </div>
                    <div className="field">
                      <label className="label">Imagem da História</label>
                      <div className="upload-zone" style={{ height: "140px", maxWidth: "300px" }} onClick={() => (document.getElementById("story-up") as HTMLInputElement).click()}>
                        {uploading === "storyImage" ? (
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
                            <Loader2 className="spin" size={24} />
                            <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{getUploadLabel("storyImage")}</span>
                          </div>
                        ) : inv.storyImage ? (
                          <div style={{ position: "relative", width: "100%", height: "100%" }}>
                            <img src={inv.storyImage || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            <div className="upload-overlay" style={{
                              position: "absolute",
                              inset: 0,
                              background: "rgba(0,0,0,0.45)",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "0.25rem",
                              color: "white",
                              opacity: 0,
                              transition: "opacity 0.2s"
                            }}>
                              <Camera size={20} />
                              <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>Alterar Imagem</span>
                            </div>
                            <div style={{
                              position: "absolute",
                              bottom: "0.5rem",
                              left: "50%",
                              transform: "translateX(-50%)",
                              background: "rgba(0,0,0,0.6)",
                              backdropFilter: "blur(4px)",
                              color: "white",
                              padding: "0.25rem 0.6rem",
                              borderRadius: "1rem",
                              fontSize: "0.7rem",
                              fontWeight: 500,
                              display: "flex",
                              alignItems: "center",
                              gap: "0.25rem",
                              pointerEvents: "none"
                            }}>
                              <Camera size={12} />
                              <span>Alterar</span>
                            </div>
                          </div>
                        ) : <Plus />}
                        <input id="story-up" type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, "storyImage")} />
                      </div>
                    </div>
                  </div>
                )}
              </div>


              {/* Guestbook */}
              <SectionToggle
                icon={<BookOpen size={20} />}
                title="Felicitações"
                desc="Permite que os convidados deixem mensagens de carinho."
                enabled={!!inv.showGuestbook}
                onToggle={v => updateInv({ showGuestbook: v })}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Moderador de Mensagens</div>
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>Novas mensagens precisam da sua aprovação para serem exibidas.</p>
                  </div>
                  <Toggle enabled={inv.requireMessageModeration !== false} onToggle={v => updateInv({ requireMessageModeration: v })} />
                </div>
              </SectionToggle>

              {/* Program */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Clock size={20} className="grad" /></div>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>Programa do Evento</h4>
                      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Defina o cronograma do seu dia especial.</p>
                    </div>
                  </div>
                  <Toggle enabled={!!inv.showProgram} onToggle={v => updateInv({ showProgram: v })} />
                </div>
                {inv.showProgram && (
                  <div style={{ borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
                    <div className="field" style={{ marginBottom: "1.5rem" }}>
                      <label className="label">Alinhamento do Programa</label>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        {[
                          { id: 'left', label: 'Esquerda' },
                          { id: 'center', label: 'Centro' },
                          { id: 'right', label: 'Direita' }
                        ].map(a => (
                          <button
                            key={a.id}
                            className={`btn ${(inv.programAlignment || 'center') === a.id ? "btn-primary" : "btn-ghost"}`}
                            style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: (inv.programAlignment || 'center') === a.id ? "white" : undefined }}
                            onClick={() => updateInv({ programAlignment: a.id as any })}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: "grid", gap: "1rem", marginBottom: "1.5rem" }}>
                      {inv.programItems?.map((item, i) => (
                        <div key={item.id} className="program-item-grid">
                          <input type="text" className="input input-plain" placeholder="10:00" value={item.time || ""} onChange={e => {
                            const newItems = [...inv.programItems]; newItems[i].time = e.target.value; updateInv({ programItems: newItems });
                          }} />
                          <input type="text" className="input input-plain" placeholder="Cerimónia" value={item.title || ""} onChange={e => {
                            const newItems = [...inv.programItems]; newItems[i].title = e.target.value; updateInv({ programItems: newItems });
                          }} />
                          <input type="text" className="input input-plain" placeholder="Local" value={item.location || ""} onChange={e => {
                            const newItems = [...inv.programItems]; newItems[i].location = e.target.value; updateInv({ programItems: newItems });
                          }} />
                          <input type="text" className="input input-plain" placeholder="Link do Mapa" value={item.map || ""} onChange={e => {
                            const newItems = [...inv.programItems]; newItems[i].map = e.target.value; updateInv({ programItems: newItems });
                          }} />
                          <button className="program-item-delete-btn" onClick={() => removeProgramItem(i)} style={{ background: "none", border: "none", color: "hsl(0 80% 60%)", cursor: "pointer" }}><Trash2 size={16} /></button>
                        </div>
                      ))}
                    </div>
                    <button className="btn btn-ghost" style={{ width: "100%", border: "2px dashed hsl(var(--border))", borderRadius: "1rem", padding: "1rem" }} onClick={() => {
                      const newItem = { id: Math.random().toString(36).slice(2), time: "", title: "", location: "", map: "" };
                      updateInv({ programItems: [...(inv.programItems || []), newItem] });
                    }}>
                      <Plus size={16} /> Adicionar Item ao Programa
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: PRESENTES */}
          {activeTab === "Presentes" && (
            <div style={{ display: "grid", gap: "2rem" }}>
              <SectionToggle
                icon={<Gift size={20} />}
                title="Lista de Presentes"
                desc="Ative para mostrar a lista de presentes e contas de contribuição."
                enabled={!!inv.showRegistry}
                onToggle={v => updateInv({ showRegistry: v })}
              />

              {inv.showRegistry && (
                <>
                  {/* Termómetro do Lar (Registry Gamified Progress) */}
                  {(() => {
                    const totalItems = inv.registryItems?.length || 0;
                    const claimedCount = inv.registryItems?.filter(item => item.claimed).length || 0;
                    const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;

                    const getHouseMessage = (rate: number) => {
                      if (totalItems === 0) return "Adicione itens à sua lista de presentes para os seus convidados poderem escolher! 🎁";
                      if (rate === 0) return "A vossa casa nova está à espera das primeiras mobílias! 🏠";
                      if (rate < 30) return "Alguns presentes a caminho! A cozinha já está a ficar equipada. 🍳";
                      if (rate < 60) return "Mais de metade dos presentes reservados! A vossa casa já tem muito conforto! 🛋️";
                      if (rate < 90) return "A vossa casa nova está quase totalmente decorada! Falta muito pouco! 📺";
                      return "Lar doce lar totalmente equipado! Prontos para começar esta nova vida! 🏡✨";
                    };

                    return (
                      <div style={{
                        background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
                        backdropFilter: "blur(24px)",
                        WebkitBackdropFilter: "blur(24px)",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "1.5rem",
                        padding: "1.5rem 2rem",
                        display: "flex",
                        alignItems: "center",
                        gap: "2rem",
                        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.03)",
                        flexWrap: "wrap",
                        marginBottom: "1.5rem"
                      }}>
                        {/* Interactive House SVG */}
                        <div style={{ position: "relative", width: "90px", height: "90px", flexShrink: 0, margin: "0 auto" }}>
                          <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%" }}>
                            {/* Roof & Walls stroke */}
                            <path
                              d="M10,45 L50,10 L90,45 L80,45 L80,90 L20,90 L20,45 Z"
                              fill="none"
                              stroke="hsl(var(--border))"
                              strokeWidth="4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {/* Door & Window stroke inside */}
                            <rect x="42" y="68" width="16" height="22" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                            <rect x="30" y="42" width="12" height="12" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                            <rect x="58" y="42" width="12" height="12" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />

                            {/* Filling area using clipPath */}
                            <g clipPath="url(#house-clip)">
                              <rect
                                x="0"
                                y={100 - (claimRate * 0.9)} // Fills up to 90px height
                                width="100"
                                height="100"
                                fill="url(#house-gold-gradient)"
                                style={{ transition: "y 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
                              />
                            </g>
                            <defs>
                              <clipPath id="house-clip">
                                <path d="M10,45 L50,10 L90,45 L80,45 L80,90 L20,90 L20,45 Z" />
                              </clipPath>
                              <linearGradient id="house-gold-gradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#fbbf24" />
                                <stop offset="100%" stopColor="#b45309" />
                              </linearGradient>
                            </defs>
                          </svg>
                          <div style={{
                            position: "absolute",
                            bottom: "0px",
                            right: "-10px",
                            background: "hsl(var(--p))",
                            color: "white",
                            padding: "0.2rem 0.45rem",
                            borderRadius: "0.5rem",
                            fontSize: "0.7rem",
                            fontWeight: 800,
                            boxShadow: "0 4px 10px hsl(var(--p)/0.2)"
                          }}>
                            {claimRate}%
                          </div>
                        </div>

                        {/* Progress Message */}
                        <div style={{ flex: 1, minWidth: "250px" }}>
                          <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "hsl(var(--p))", letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
                            Termómetro do Lar 🏡
                          </span>
                          <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                            {claimedCount} de {totalItems} Presentes Reservados
                          </h4>
                          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, marginTop: "0.5rem" }}>
                            {getHouseMessage(claimRate)}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Accounts */}
                  <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem" }}>Contas para Contribuição (M-Pesa, e-Mola, Banco)</h3>
                      <button className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
                        const newAcc: RegistryAccount = { id: Math.random().toString(), type: 'MPESA', accountHolder: '', accountNumber: '' };
                        updateInv({ registryAccounts: [...inv.registryAccounts, newAcc] });
                      }}>
                        <Plus size={14} /> Adicionar Conta
                      </button>
                    </div>
                    <div style={{ display: "grid", gap: "1rem" }}>
                      {inv.registryAccounts.map((acc, i) => {
                        const isCustom = customBanks[acc.id] || (acc.bankName && !MOZ_BANKS.includes(acc.bankName));
                        const selectValue = isCustom ? 'OUTRO' : (acc.bankName || '');
                        return (
                          <div key={acc.id} className={`registry-account-grid ${acc.type === 'IBAN' ? 'has-bank' : ''}`}>
                            <div className="field">
                              <label className="label">Tipo</label>
                              <select className="input input-plain" value={acc.type} onChange={e => {
                                const next = [...inv.registryAccounts];
                                next[i].type = e.target.value as any;
                                updateInv({ registryAccounts: next });
                              }}>
                                <option value="MPESA">M-Pesa</option>
                                <option value="EMOLA">e-Mola</option>
                                <option value="MKESH">M-Kesh</option>
                                <option value="IBAN">Banco</option>
                                <option value="OTHER">Outro</option>
                              </select>
                            </div>
                            {acc.type === 'IBAN' && (
                              <div className="field">
                                <label className="label">Banco</label>
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                                  <select
                                    className="input input-plain"
                                    value={selectValue}
                                    onChange={e => {
                                      const val = e.target.value;
                                      const next = [...inv.registryAccounts];
                                      if (val === 'OUTRO') {
                                        setCustomBanks(prev => ({ ...prev, [acc.id]: true }));
                                        next[i].bankName = '';
                                      } else {
                                        setCustomBanks(prev => ({ ...prev, [acc.id]: false }));
                                        next[i].bankName = val;
                                      }
                                      updateInv({ registryAccounts: next });
                                    }}
                                  >
                                    <option value="">Selecionar Banco...</option>
                                    {MOZ_BANKS.map(b => (
                                      <option key={b} value={b}>{b}</option>
                                    ))}
                                    <option value="OUTRO">Outro (especificar)</option>
                                  </select>
                                  {isCustom && (
                                    <input
                                      type="text"
                                      className="input input-plain"
                                      placeholder="Nome do Banco"
                                      value={acc.bankName || ''}
                                      onChange={e => {
                                        const next = [...inv.registryAccounts];
                                        next[i].bankName = e.target.value;
                                        updateInv({ registryAccounts: next });
                                      }}
                                    />
                                  )}
                                </div>
                              </div>
                            )}
                            <div className="field">
                              <label className="label">Titular</label>
                              <input type="text" className="input input-plain" placeholder="Nome na conta" value={acc.accountHolder} onChange={e => {
                                const next = [...inv.registryAccounts];
                                next[i].accountHolder = e.target.value;
                                updateInv({ registryAccounts: next });
                              }} />
                            </div>
                            <div className="field">
                              <label className="label">Conta / NIB / IBAN</label>
                              <input type="text" className="input input-plain" placeholder="Número de conta, NIB ou IBAN" value={acc.accountNumber} onChange={e => {
                                const next = [...inv.registryAccounts];
                                next[i].accountNumber = e.target.value;
                                updateInv({ registryAccounts: next });
                              }} />
                            </div>
                            <button className="registry-account-delete-btn" onClick={() => removeRegistryAccount(i)} style={{ padding: "0.75rem", color: "hsl(var(--error))", background: "none", border: "none", cursor: "pointer" }}><Trash2 size={18} /></button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Items */}
                  <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem" }}>Lista de Itens Desejados</h3>
                      <button className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
                        const newItem: RegistryItem = { id: Math.random().toString(), name: '' };
                        updateInv({ registryItems: [...inv.registryItems, newItem] });
                      }}>
                        <Plus size={14} /> Adicionar Item
                      </button>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
                      {inv.registryItems.map((item, i) => (
                        <div key={item.id} style={{ background: "hsl(var(--card2))", padding: "1.5rem", borderRadius: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                            <div className="field">
                              <label className="label">Nome do Item</label>
                              <input type="text" className="input input-plain" placeholder="Ex: Jogo de Jantar" value={item.name} onChange={e => {
                                const next = [...inv.registryItems];
                                next[i].name = e.target.value;
                                updateInv({ registryItems: next });
                              }} />
                            </div>
                            <div className="field">
                              <label className="label">Link (Opcional)</label>
                              <input type="text" className="input input-plain" placeholder="https://..." value={item.link || ""} onChange={e => {
                                const next = [...inv.registryItems];
                                next[i].link = e.target.value;
                                updateInv({ registryItems: next });
                              }} />
                            </div>
                            {item.claimed && (
                              <div style={{
                                background: "hsl(145 60% 50% / 0.08)",
                                border: "1px solid hsl(145 60% 50% / 0.15)",
                                borderRadius: "1rem",
                                padding: "1rem",
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem"
                              }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "hsl(145 60% 40%)", fontWeight: 700, fontSize: "0.85rem" }}>
                                  <Check size={16} /> Reservado
                                </div>
                                <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg))" }}>
                                  Por: <strong>{item.claimedBy || "Convidado Anónimo"}</strong>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleUnclaimItem(i)}
                                  style={{
                                    marginTop: "0.25rem",
                                    padding: "0.4rem 0.8rem",
                                    borderRadius: "0.5rem",
                                    background: "hsl(var(--bg))",
                                    border: "1px solid hsl(var(--border))",
                                    color: "hsl(var(--fg2))",
                                    fontSize: "0.75rem",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    alignSelf: "flex-start"
                                  }}
                                >
                                  Anular Reserva
                                </button>
                              </div>
                            )}
                          </div>
                          <button onClick={() => removeRegistryItem(i)} className="btn btn-ghost" style={{ color: "hsl(var(--error))", alignSelf: "flex-end" }}><Trash2 size={16} /> Remover</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          {/* TAB: TEXTOS */}
          {activeTab === "Textos" && (
            <div style={{ display: "grid", gap: "2rem" }}>

              {/* Introduction & Splash */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Sparkles size={18} className="grad" /> Tela de Abertura & Introdução
                </h3>
                <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                  <div className="field">
                    <label className="label">Título da Abertura (Splash)</label>
                    <input type="text" className="input" placeholder="Ex: Convite de Casamento" value={inv.splashIntro || ""} onChange={e => updateInv({ splashIntro: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Botão de Entrada (Splash)</label>
                    <input type="text" className="input" placeholder="Ex: Abrir Convite" value={inv.splashButton || ""} onChange={e => updateInv({ splashButton: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Frase de Boas-vindas</label>
                    <input type="text" className="input" placeholder="Ex: Convidam vos ao" value={inv.welcomeText || ""} onChange={e => updateInv({ welcomeText: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título do Evento</label>
                    <input type="text" className="input" placeholder="Ex: Casamento" value={inv.eventTitle || ""} onChange={e => updateInv({ eventTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título da Animação (Caminhos)</label>
                    <input type="text" className="input" placeholder="Ex: Dois Caminhos, Um Destino" value={inv.coupleTitle || ""} onChange={e => updateInv({ coupleTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Subtítulo da Animação (Caminhos)</label>
                    <input type="text" className="input" placeholder="Ex: Onde o amor se une para sempre" value={inv.coupleSubtitle || ""} onChange={e => updateInv({ coupleSubtitle: e.target.value })} />
                  </div>
                </div>
              </div>

              {/* Parents Blessing */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>Bênção & Pais dos Noivos</h4>
                      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Exibe a bênção e o nome dos pais dos noivos no início.</p>
                    </div>
                  </div>
                  <Toggle enabled={inv.showParents !== false} onToggle={v => updateInv({ showParents: v })} />
                </div>
                {inv.showParents !== false && (
                  <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
                    <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                      <div className="field" style={{ gridColumn: "1/-1" }}>
                        <label className="label">Título da Bênção</label>
                        <input type="text" className="input" placeholder="Ex: Com a bênção de Deus" value={inv.parentsText || ""} onChange={e => updateInv({ parentsText: e.target.value })} />
                      </div>
                      <div className="field">
                        <label className="label">Mãe da Noiva</label>
                        <input type="text" className="input" placeholder="Ex: Maria Silva" value={inv.brideMother || ""} onChange={e => updateInv({ brideMother: e.target.value })} />
                        {brideMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideMotherError}</div>}
                      </div>
                      <div className="field">
                        <label className="label">Pai da Noiva</label>
                        <input type="text" className="input" placeholder="Ex: José Silva" value={inv.brideFather || ""} onChange={e => updateInv({ brideFather: e.target.value })} />
                        {brideFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideFatherError}</div>}
                      </div>
                      <div className="field">
                        <label className="label">Mãe do Noivo</label>
                        <input type="text" className="input" placeholder="Ex: Ana Santos" value={inv.groomMother || ""} onChange={e => updateInv({ groomMother: e.target.value })} />
                        {groomMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomMotherError}</div>}
                      </div>
                      <div className="field">
                        <label className="label">Pai do Noivo</label>
                        <input type="text" className="input" placeholder="Ex: António Santos" value={inv.groomFather || ""} onChange={e => updateInv({ groomFather: e.target.value })} />
                        {groomFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomFatherError}</div>}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sections Custom Headings */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Type size={18} className="grad" /> Títulos das Seções do Convite
                </h3>
                <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                  <div className="field">
                    <label className="label">Título: Nossa História</label>
                    <input type="text" className="input" placeholder="Ex: Nossa História" value={inv.storyTitle || ""} onChange={e => updateInv({ storyTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título: Programa do Dia</label>
                    <input type="text" className="input" placeholder="Ex: Programa do Dia" value={inv.programTitle || ""} onChange={e => updateInv({ programTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título: Galeria de Fotos</label>
                    <input type="text" className="input" placeholder="Ex: Galeria de Fotos" value={inv.galleryTitle || ""} onChange={e => updateInv({ galleryTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título: Felicitações</label>
                    <input type="text" className="input" placeholder="Ex: Felicitações" value={inv.messagesTitle || ""} onChange={e => updateInv({ messagesTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título: Confirmar Presença (RSVP)</label>
                    <input type="text" className="input" placeholder="Ex: Confirmar Presença" value={inv.rsvpTitle || ""} onChange={e => updateInv({ rsvpTitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Título: Seção de Mesas</label>
                    <input type="text" className="input" placeholder="Ex: Mapa de Mesas" value={inv.seatingTitle || ""} onChange={e => updateInv({ seatingTitle: e.target.value })} />
                  </div>
                  <div className="field" style={{ gridColumn: "1/-1" }}>
                    <label className="label">Título: Lista de Presentes</label>
                    <input type="text" className="input" placeholder="Ex: Lista de Presentes" value={inv.registryTitle || ""} onChange={e => updateInv({ registryTitle: e.target.value })} />
                  </div>
                </div>
              </div>

            </div>
          )}
          {/* TAB: AVANÇADO */}
          {activeTab === "Avançado" && (
            <div style={{ display: "grid", gap: "2rem" }}>
              {/* Colors Overrides */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Palette size={18} className="grad" /> Cores Personalizadas
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
                  {[
                    { key: 'primary', label: 'Cor Principal' },
                    { key: 'secondary', label: 'Cor Secundária' },
                    { key: 'bg', label: 'Fundo (Background)' },
                    { key: 'card', label: 'Cartões/Seções' },
                    { key: 'text', label: 'Texto Principal' },
                    { key: 'muted', label: 'Texto Secundário' },
                  ].map(c => (
                    <div key={c.key} className="field">
                      <label className="label">{c.label}</label>
                      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                        <div
                          style={{
                            width: "3rem", height: "3rem", borderRadius: "1rem",
                            background: inv.customColors?.[c.key as keyof typeof inv.customColors] || tmpl.colors[c.key as keyof typeof tmpl.colors] || "#ffffff",
                            border: "1px solid hsl(var(--border))", cursor: "pointer",
                            boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
                            position: "relative", flexShrink: 0,
                            overflow: "hidden"
                          }}
                          onClick={() => (document.getElementById(`color-${c.key}`) as HTMLInputElement).click()}
                        >
                          <input
                            id={`color-${c.key}`}
                            type="color"
                            value={inv.customColors?.[c.key as keyof typeof inv.customColors] || tmpl.colors[c.key as keyof typeof tmpl.colors] || "#ffffff"}
                            onChange={e => updateInv({ customColors: { ...inv.customColors, [c.key]: e.target.value } })}
                            style={{ position: "absolute", opacity: 0, inset: 0, width: "100%", height: "100%", cursor: "pointer", scale: "2" }}
                          />
                        </div>
                        <input
                          type="text"
                          className="input"
                          style={{ paddingLeft: "1.25rem", flex: 1 }}
                          value={inv.customColors?.[c.key as keyof typeof inv.customColors] || ""}
                          onChange={e => updateInv({ customColors: { ...inv.customColors, [c.key]: e.target.value } })}
                          placeholder={tmpl.colors[c.key as keyof typeof tmpl.colors]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {inv.customColors && Object.keys(inv.customColors).length > 0 && (
                  <button className="btn btn-ghost" style={{ marginTop: "1.5rem", color: "hsl(var(--error))" }} onClick={() => updateInv({ customColors: undefined })}>
                    Limpar Cores Personalizadas
                  </button>
                )}
              </div>

              {/* Typography */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Type size={18} className="grad" /> Tipografia
                </h3>
                <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                  <div className="field">
                    <label className="label">Fonte de Título</label>
                    <select
                      className="input input-plain"
                      value={inv.customFonts?.heading || ""}
                      onChange={e => updateInv({ customFonts: { ...inv.customFonts, heading: e.target.value } })}
                    >
                      <option value="">Padrão do Template ({tmpl.fonts.heading})</option>
                      <option value="Playfair Display">Playfair Display (Serif)</option>
                      <option value="Outfit">Outfit (Sans)</option>
                      <option value="Montserrat">Montserrat</option>
                      <option value="Cormorant Garamond">Cormorant Garamond</option>
                      <option value="Dancing Script">Dancing Script (Script)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label className="label">Fonte de Corpo</label>
                    <select
                      className="input input-plain"
                      value={inv.customFonts?.body || ""}
                      onChange={e => updateInv({ customFonts: { ...inv.customFonts, body: e.target.value } })}
                    >
                      <option value="">Padrão do Template ({tmpl.fonts.body})</option>
                      <option value="Outfit">Outfit</option>
                      <option value="Inter">Inter</option>
                      <option value="Roboto">Roboto</option>
                      <option value="Open Sans">Open Sans</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Layout & Style Overrides */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Layout size={18} className="grad" /> Layout & Bordas
                </h3>
                <div className="settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                  <div className="field" style={{ gridColumn: "1/-1" }}>
                    <label className="label">Formato das Fotos do Casal</label>
                    <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                      {[
                        { id: 'arch', label: 'Arco' },
                        { id: 'diamond', label: 'Diamante' },
                        { id: 'circle', label: 'Circular' },
                        { id: 'square', label: 'Quadrado' },
                        { id: 'squircle', label: 'Squircle' },
                        { id: 'polaroid', label: 'Polaroid' },
                        { id: 'heart', label: 'Coração' }
                      ].map(s => (
                        <button
                          key={s.id}
                          onClick={() => updateInv({ photoShape: s.id as any })}
                          className={`btn ${(inv.photoShape || tmpl.styles.photoShape) === s.id ? "btn-primary" : "btn-ghost"}`}
                          style={{ padding: "0.5rem 1.25rem", fontSize: "0.85rem", color: (inv.photoShape || tmpl.styles.photoShape) === s.id ? "white" : undefined }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field">
                    <label className="label">Estrutura da Página</label>
                    <div className="button-options-row" style={{ display: "flex", gap: "0.5rem" }}>
                      {[
                        { id: 'centered', label: 'Centrado' },
                        { id: 'magazine', label: 'Revista' }
                      ].map(l => (
                        <button
                          key={l.id}
                          className={`btn ${(inv.layout || tmpl.styles.layout) === l.id ? "btn-primary" : "btn-ghost"}`}
                          style={{ flex: 1, padding: "0.6rem", fontSize: "0.85rem", color: (inv.layout || tmpl.styles.layout) === l.id ? "white" : undefined }}
                          onClick={() => updateInv({ layout: l.id as any })}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field">
                    <label className="label">Estilo de Moldura</label>
                    <div className="button-options-row" style={{ display: "flex", gap: "0.5rem" }}>
                      {[
                        { id: 'none', label: 'Nenhum' },
                        { id: 'thin', label: 'Fina' },
                        { id: 'ornate', label: 'Ornada' }
                      ].map(b => (
                        <button
                          key={b.id}
                          className={`btn ${(inv.borderStyle || tmpl.styles.borderStyle) === b.id ? "btn-primary" : "btn-ghost"}`}
                          style={{ flex: 1, padding: "0.6rem", fontSize: "0.85rem", color: (inv.borderStyle || tmpl.styles.borderStyle) === b.id ? "white" : undefined }}
                          onClick={() => updateInv({ borderStyle: b.id as any })}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Entrance Screen (Splash) */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>Ecrã de Boas-vindas (Splash)</h4>
                      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Mostra uma bela introdução interativa antes de abrir o convite.</p>
                    </div>
                  </div>
                  <Toggle enabled={inv.showSplash !== false} onToggle={v => updateInv({ showSplash: v })} />
                </div>
                {inv.showSplash !== false && (
                  <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
                    <div className="field">
                      <label className="label">Estilo da Entrada</label>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        {[
                          { id: 'envelope', label: 'Envelope Animado ✉️' },
                          { id: 'clean', label: 'Entrada Limpa ✨' },
                          { id: 'hero', label: 'Capa de Foto 📸' },
                          { id: 'gatefold', label: 'Portas Deslizantes 🚪' }
                        ].map(e => {
                          const isSelected = (inv.splashStyle || 'envelope') === e.id;
                          return (
                            <button
                              key={e.id}
                              className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                              style={{
                                flex: 1,
                                minWidth: "150px",
                                padding: "0.8rem",
                                fontSize: "0.85rem",
                                color: isSelected ? "white" : undefined,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.35rem"
                              }}
                              onClick={() => updateInv({ splashStyle: e.id as any })}
                            >
                              {e.label}
                            </button>
                          );
                        })}
                      </div>
                      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                        Escolha se prefere a animação de envelope de cera ou uma entrada limpa e minimalista com tipografia elegante.
                      </p>
                    </div>

                    <div className="field">
                      <label className="label">Efeito Sonoro da Abertura</label>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        {[
                          { id: 'default', label: 'Padrão do Estilo ⚙️' },
                          { id: 'chime', label: 'Sinos de Cristal 🔔' },
                          { id: 'open', label: 'Papel Deslizante ✉️' },
                          { id: 'none', label: 'Sem Som 🔇' }
                        ].map(s => {
                          const isSelected = (inv.splashSound || 'default') === s.id;
                          return (
                            <button
                              key={s.id}
                              className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                              style={{
                                flex: 1,
                                minWidth: "150px",
                                padding: "0.8rem",
                                fontSize: "0.85rem",
                                color: isSelected ? "white" : undefined,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.35rem"
                              }}
                              onClick={() => updateInv({ splashSound: s.id as any })}
                            >
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                        Defina o efeito sonoro tocado assim que o convidado abre a tela de boas-vindas do convite.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Effects & Animations */}
              <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Sparkles size={18} className="grad" /> Efeitos & Animações
                </h3>
                <p style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>
                  ✨ <strong>Sugestão Vitana:</strong> Ative um efeito especial para dar um toque mágico e inesquecível ao vosso convite digital de casamento! Todos os efeitos estão totalmente desbloqueados para si.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2rem" }}>
                  <div className="field">
                    <label className="label">Efeito Especial (Overlay)</label>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      {[
                        { id: 'none', label: 'Nenhum 🚫' },
                        { id: 'petals', label: 'Pétalas 🌸' },
                        { id: 'bubbles', label: 'Bolhas 🫧' },
                        { id: 'confetti', label: 'Confettis 🎉' },
                        { id: 'stars', label: 'Estrelas ✨' },
                        { id: 'hearts', label: 'Corações 💕' }
                      ].map(e => {
                        const isSelected = (inv.specialEffect || tmpl.styles.specialEffect || 'none') === e.id;
                        return (
                          <button
                            key={e.id}
                            className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                            style={{
                              flex: 1,
                              minWidth: "140px",
                              padding: "0.8rem",
                              fontSize: "0.85rem",
                              color: isSelected ? "white" : undefined,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "0.35rem"
                            }}
                            onClick={() => updateInv({ specialEffect: e.id as any })}
                          >
                            {e.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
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
    </div>
  );
}

