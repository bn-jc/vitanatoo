"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, User, Image as Img, ChevronLeft, ChevronRight, Send, Loader2, Plus, Check, Palette, Calendar, Music, Trash2, Eye, Upload, MapPin } from "lucide-react";
import { createInvitation } from "@/lib/invitations";
import { TEMPLATES } from "@/lib/templates";
import Link from "next/link";

const STEPS = ["Template", "Nomes", "Detalhes", "Fotos"] as const;
type Step = typeof STEPS[number];

type PhotoRole = "bride" | "groom" | "splash" | "gallery" | "video";
interface PhotoItem {
  url: string;
  role: PhotoRole | null;
  type: "image" | "video";
}

import { getCurrentUser } from "@/lib/users";
import { compressImage } from "@/lib/image";
import { useToast } from "@/components/ui/Toast";

export default function OnboardingPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    }>
      <OnboardingWizard />
    </Suspense>
  );
}

function OnboardingWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error } = useToast();
  // If query params arrive from QuickCreateModal, start on the Names step
  const prefillBride = searchParams.get("bride") || "";
  const prefillGroom = searchParams.get("groom") || "";
  const prefillDate  = searchParams.get("date")  || "";
  const initialStep: Step = (prefillBride || prefillGroom) ? "Nomes" : "Template";

  const [step, setStep] = useState<Step>(initialStep);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<"music" | "batch" | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadFileIndex, setUploadFileIndex] = useState<number>(0);
  const [uploadTotalFiles, setUploadTotalFiles] = useState<number>(0);
  const [templateId, setTemplateId] = useState("onyx");
  const [hoveredTmpl, setHoveredTmpl] = useState<string | null>(null);
  const [activeTemplates, setActiveTemplates] = useState<any[]>(TEMPLATES);

  useEffect(() => {
    async function fetchTemplates() {
      try {
        const res = await fetch("/api/templates");
        if (res.ok) {
          const data = await res.json();
          if (data.templates && data.templates.length > 0) {
            setActiveTemplates(data.templates);
            // Default to first active template if current is not in active list
            if (!data.templates.some((t: any) => t.id === "onyx")) {
              setTemplateId(data.templates[0].id);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load active templates:", err);
      }
    }
    fetchTemplates();
  }, []);
  
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [form, setForm] = useState({
    brideName: prefillBride,
    groomName: prefillGroom,
    brideFather: "",
    brideMother: "",
    groomFather: "",
    groomMother: "",
    eventDate: prefillDate,
    location: "",
    musicUrl: ""
  });
  const idx = STEPS.indexOf(step);

  React.useEffect(() => {
    async function check() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
      }
    }
    check();
  }, [router]);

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

  const handleBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (photos.length >= 10) {
      error("Limite máximo de 10 fotos atingido.");
      return;
    }

    let allowedCount = 10 - photos.length;
    let filesToUpload = Array.from(files);
    if (filesToUpload.length > allowedCount) {
      error(`Só é possível carregar até 10 fotos no total. Apenas as primeiras ${allowedCount} serão carregadas.`);
      filesToUpload = filesToUpload.slice(0, allowedCount);
    }

    setUploading("batch");
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(filesToUpload.length);
    const newPhotos: PhotoItem[] = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      setUploadFileIndex(i + 1);
      setUploadProgress(0);
      try {
        const compressedFile = await compressImage(filesToUpload[i]);
        const data = await uploadWithProgress(compressedFile);
        if (data.url) {
          const type = filesToUpload[i].type.startsWith("video/") ? "video" : "image";
          newPhotos.push({ url: data.url, role: null, type });
        }
      } catch (err) {
        console.error("Upload failed", err);
      }
    }

    setPhotos(prev => [...prev, ...newPhotos]);
    setUploading(null);
    setUploadProgress(null);
    setUploadFileIndex(0);
    setUploadTotalFiles(0);
  };

  const uploadMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading("music");
    setUploadProgress(0);
    try {
      const data = await uploadWithProgress(file);
      if (data.url) setForm(p => ({ ...p, musicUrl: data.url }));
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(null);
      setUploadProgress(null);
    }
  };

  const assignRole = (photoIndex: number, role: PhotoRole) => {
    setPhotos(prev => {
      const next = [...prev];
      // Unassign this role from any other photo
      next.forEach(p => { if (p.role === role) p.role = null; });
      // Assign to this photo
      next[photoIndex].role = role;
      return next;
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const getRolePhoto = (role: PhotoRole) => photos.find(p => p.role === role)?.url || "";

  const handleComplete = async () => {
    setLoading(true);
    try {
      const inv = await createInvitation({
        title: `Casamento de ${form.brideName} & ${form.groomName}`,
        ...form,
        templateId,
        status: 'PUBLISHED',
        brideImage: getRolePhoto("bride"),
        groomImage: getRolePhoto("groom"),
        splashImage: getRolePhoto("splash"),
        galleryImages: [getRolePhoto("gallery")],
        storyImage: getRolePhoto("gallery"),
        showVideo: false,
        showGallery: !!getRolePhoto("gallery"),
      });
      if (inv) {
        router.push(`/dashboard/${inv.id}?created=true`);
      } else {
        setLoading(false);
      }
    } catch (err: any) {
      error(err.message || "Erro ao criar convite");
      setLoading(false);
    }
  };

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

  const brideNameError = form.brideName ? validateName(form.brideName, true) : null;
  const groomNameError = form.groomName ? validateName(form.groomName, true) : null;
  const brideMotherError = form.brideMother ? validateName(form.brideMother) : null;
  const brideFatherError = form.brideFather ? validateName(form.brideFather) : null;
  const groomMotherError = form.groomMother ? validateName(form.groomMother) : null;
  const groomFatherError = form.groomFather ? validateName(form.groomFather) : null;
  const dateError = form.eventDate ? validateDate(form.eventDate) : null;

  const rolesAssigned = photos.filter(p => p.role === "bride").length > 0 &&
                        photos.filter(p => p.role === "groom").length > 0 &&
                        photos.filter(p => p.role === "splash").length > 0;

  const canNext = step === "Template" ? true
    : step === "Nomes" ? (!!(form.brideName && form.groomName) && !brideNameError && !groomNameError && !brideMotherError && !brideFatherError && !groomMotherError && !groomFatherError)
    : step === "Detalhes" ? (!!form.eventDate && !dateError)
    : true; // Fotos step is always skippable

  const [showParents, setShowParents] = React.useState(false);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div className="mesh-bg" />

      {/* Logo */}
      <Link href="/dashboard" className="brand anim-up" style={{ marginBottom: "2.5rem" }}>
        <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
        <span className="brand-name">Vitana.rsvp</span>
      </Link>

      {/* Step progress */}
      <div className="progress-track anim-up anim-up-d1" style={{ width: "100%", maxWidth: 640 }}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`step-dot ${idx >= i ? "done" : ""}`}>
              {idx > i ? <Check size={15} /> : i === 0 ? <Palette size={15} /> : i === 1 ? <User size={15} /> : i === 2 ? <Calendar size={15} /> : <Img size={15} />}
            </div>
            {i < STEPS.length - 1 && <div className={`step-line ${idx > i ? "done" : ""}`} />}
          </React.Fragment>
        ))}
      </div>

      {/* Card */}
      <div className="auth-card anim-up anim-up-d2 glow" style={{ maxWidth: step === "Template" || step === "Fotos" ? 900 : 640, width: "100%", marginTop: "1.5rem", position: "relative" }}>

        {/* STEP 0: Template */}
        {step === "Template" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "2.5rem" }} className="invite-hero">
            <div>
              <div style={{ marginBottom: "2rem" }}>
                <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Escolha um Template 🎨</h2>
                <p style={{ color: "hsl(var(--fg2))" }}>Pode mudar o template a qualquer momento. <Link href="/templates" style={{ color: "hsl(var(--p))", fontWeight: 700, textDecoration: "none" }}>Ver todos os {TEMPLATES.length} →</Link></p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(85px, 1fr))", gap: "0.75rem" }}>
                {activeTemplates.map(t => (
                  <button key={t.id} onClick={() => setTemplateId(t.id)}
                    style={{ position: "relative", border: `2px solid ${templateId === t.id ? t.colors.primary : "hsl(var(--border))"}`, borderRadius: "1rem", overflow: "hidden", cursor: "pointer", padding: 0, background: "none", transition: "all 0.2s", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
                    <div style={{ height: 60, background: t.colors.bg, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                      <div style={{ width: 30, height: 30, borderRadius: "50%", background: `linear-gradient(135deg, ${t.colors.primary}, ${t.colors.secondary})`, opacity: 0.9 }} />
                      {templateId === t.id && (
                        <div style={{ position: "absolute", top: "0.3rem", right: "0.3rem", width: "1rem", height: "1rem", borderRadius: "50%", background: t.colors.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <Check size={10} color="white" />
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "0.4rem", background: "hsl(var(--card2))", fontSize: "0.65rem", fontWeight: 700, textAlign: "center", color: "hsl(var(--fg))" }}>{t.name.split(' ')[0]}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="glass" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", border: `1px solid hsl(var(--p)/0.2)` }}>
              <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))", display: "flex", alignItems: "center", gap: "0.5rem" }}><Eye size={14} /> Pré-visualização</h4>
              {(() => {
                const t = TEMPLATES.find(x => x.id === templateId) || TEMPLATES[0];
                return (
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div style={{ width: "100%", aspectRatio: "4/5", borderRadius: "1rem", background: t.colors.bg, border: `1px solid ${t.colors.primary}20`, padding: "1rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.5rem", position: "relative", overflow: "hidden" }}>
                      <div style={{ width: "60%", height: "2px", background: t.colors.primary, opacity: 0.3 }} />
                      <div style={{ width: 40, height: 40, borderRadius: t.styles.photoShape === 'circle' ? '50%' : t.styles.photoShape === 'diamond' ? '0' : '0.5rem', transform: t.styles.photoShape === 'diamond' ? 'rotate(45deg)' : 'none', background: `linear-gradient(135deg, ${t.colors.primary}40, ${t.colors.secondary}20)`, border: `1px solid ${t.colors.primary}40`, marginBottom: "0.5rem" }} />
                      <div style={{ fontFamily: t.fonts.heading, fontSize: "1rem", fontWeight: 700, color: t.colors.text }}>Noiva & Noivo</div>
                      <div style={{ fontSize: "0.5rem", color: t.colors.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>12 de Outubro, 2024</div>
                      <div style={{ width: "40%", height: "1px", background: t.colors.primary, opacity: 0.2 }} />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* STEP 1: Names */}
        {step === "Nomes" && (
          <>
            <div style={{ marginBottom: "2rem" }}>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Quem vai casar? 💍</h2>
              <p style={{ color: "hsl(var(--fg2))" }}>Insira os nomes dos noivos para começar.</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Nome da Noiva</label>
                <div className="input-wrap"><User className="input-icon" size={17} /><input type="text" placeholder="Ex: Maria" className="input" value={form.brideName} onChange={e => setForm(p => ({ ...p, brideName: e.target.value }))} /></div>
                {brideNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideNameError}</div>}
              </div>
              <div className="field">
                <label className="label">Nome do Noivo</label>
                <div className="input-wrap"><User className="input-icon" size={17} /><input type="text" placeholder="Ex: João" className="input" value={form.groomName} onChange={e => setForm(p => ({ ...p, groomName: e.target.value }))} /></div>
                {groomNameError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomNameError}</div>}
              </div>

              {/* Collapsible parent names */}
              <button
                type="button"
                onClick={() => setShowParents(p => !p)}
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "none", border: "none", color: "hsl(var(--p))", fontWeight: 700, fontSize: "0.85rem", cursor: "pointer", padding: "0.25rem 0", width: "fit-content" }}
              >
                <span style={{ fontSize: "1.1rem", transition: "transform 0.2s", display: "inline-block", transform: showParents ? "rotate(90deg)" : "none" }}>›</span>
                {showParents ? "Ocultar nomes da família" : "Adicionar família (opcional)"}
              </button>

              {showParents && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid hsl(var(--p)/0.2)" }}>
                  <div className="responsive-two-col">
                    <div className="field">
                      <label className="label">Mãe da Noiva</label>
                      <div className="input-wrap"><User className="input-icon" size={17} /><input type="text" placeholder="Ex: Maria Silva" className="input" value={form.brideMother} onChange={e => setForm(p => ({ ...p, brideMother: e.target.value }))} /></div>
                      {brideMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideMotherError}</div>}
                    </div>
                    <div className="field">
                      <label className="label">Pai da Noiva</label>
                      <div className="input-wrap"><User className="input-icon" size={17} /><input type="text" placeholder="Ex: José Silva" className="input" value={form.brideFather} onChange={e => setForm(p => ({ ...p, brideFather: e.target.value }))} /></div>
                      {brideFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideFatherError}</div>}
                    </div>
                  </div>
                  <div className="responsive-two-col">
                    <div className="field">
                      <label className="label">Mãe do Noivo</label>
                      <div className="input-wrap"><User className="input-icon" size={17} /><input type="text" placeholder="Ex: Ana Santos" className="input" value={form.groomMother} onChange={e => setForm(p => ({ ...p, groomMother: e.target.value }))} /></div>
                      {groomMotherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomMotherError}</div>}
                    </div>
                    <div className="field">
                      <label className="label">Pai do Noivo</label>
                      <div className="input-wrap"><User className="input-icon" size={17} /><input type="text" placeholder="Ex: António Santos" className="input" value={form.groomFather} onChange={e => setForm(p => ({ ...p, groomFather: e.target.value }))} /></div>
                      {groomFatherError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomFatherError}</div>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* STEP 2: Details */}
        {step === "Detalhes" && (
          <>
            <div style={{ marginBottom: "2rem" }}>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Quando será o grande dia? 📅</h2>
              <p style={{ color: "hsl(var(--fg2))" }}>Partilhe a data e local do vosso casamento.</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Data do Casamento</label>
                <div className="input-wrap"><Calendar className="input-icon" size={17} /><input type="date" className="input" value={form.eventDate} onChange={e => setForm(p => ({ ...p, eventDate: e.target.value }))} /></div>
                {dateError && <div style={{ color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {dateError}</div>}
              </div>
              <div className="field">
                <label className="label">Local do Casamento</label>
                <div className="input-wrap"><MapPin className="input-icon" size={17} /><input type="text" placeholder="Ex: Salão de Festas, Maputo" className="input" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} /></div>
              </div>
              <div className="field">
                <label className="label">Música de Fundo (Upload MP3)</label>
                <div style={{ position: "relative", width: "100%" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
                    <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "0.75rem", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {uploading === "music" ? <Loader2 className="anim-spin" size={20} color="hsl(var(--p))" /> : <Music size={20} color={form.musicUrl ? "hsl(var(--p))" : "hsl(var(--fg2))"} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem" }}>{form.musicUrl ? "Música carregada" : uploading === "music" ? (uploadProgress !== null ? `Carregando... (${uploadProgress}%)` : "Carregando...") : "Escolher arquivo MP3"}</div>
                      <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{form.musicUrl ? "Música de fundo activa" : "Formatos aceites: .mp3, .wav"}</div>
                    </div>
                    {form.musicUrl && <button onClick={() => setForm(p => ({ ...p, musicUrl: "" }))} style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "none", border: "none", color: "hsl(var(--error))", cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}><Trash2 size={18} /></button>}
                  </div>
                  {!form.musicUrl && !uploading && <input type="file" accept="audio/*" onChange={uploadMusic} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />}
                </div>
              </div>
            </div>
          </>
        )}

        {/* STEP 3: Photos (Batch Upload & Identify) */}
        {step === "Fotos" && (
          <div style={{ display: "grid", gridTemplateColumns: photos.length > 0 ? "1fr 320px" : "1fr", gap: "2.5rem" }} className="invite-hero">
            <div>
              <div style={{ marginBottom: "2rem" }}>
                <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Fotos Especiais 📸</h2>

                {(() => {
                  const hasBride = photos.some(p => p.role === "bride");
                  const hasGroom = photos.some(p => p.role === "groom");
                  const hasSplash = photos.some(p => p.role === "splash");
                  
                  const uploadedCount = photos.length;
                  const missingUploads = 4 - uploadedCount;
                  
                  const assignedCount = (hasBride ? 1 : 0) + (hasGroom ? 1 : 0) + (hasSplash ? 1 : 0);
                  // 4 tasks: (1) Upload min 4, (2) Splash, (3) Bride, (4) Groom
                  const progressPct = Math.round(((Math.min(uploadedCount, 4) / 4 + (hasSplash ? 1 : 0) + (hasBride ? 1 : 0) + (hasGroom ? 1 : 0)) / 4) * 100);
                  
                  let nextStepMsg = "";
                  let nextStepIcon = "👉";
                  
                  if (uploadedCount < 4) {
                    nextStepIcon = "📸";
                    if (uploadedCount === 0) {
                      nextStepMsg = "Passo 1: Carregue pelo menos 4 fotos. Clique no botão pontilhado abaixo para selecionar e carregar as vossas fotos.";
                    } else {
                      nextStepMsg = `Passo 1: Carregue mais ${missingUploads} ${missingUploads === 1 ? "foto" : "fotos"} (carregou ${uploadedCount} de 4 fotos recomendadas).`;
                    }
                  } else if (assignedCount < 3) {
                    const missing = [];
                    if (!hasSplash) missing.push("Capa");
                    if (!hasBride) missing.push("Noiva");
                    if (!hasGroom) missing.push("Noivo");
                    nextStepMsg = `Passo 2: Identifique quem é quem! Atribua a função de [${missing.join(", ")}] clicando nos botões coloridos no fundo de cada imagem.`;
                  } else {
                    nextStepMsg = "✨ Tudo pronto! O mínimo de fotos foi carregado e todas as fotos especiais foram identificadas. Já pode clicar em 'Criar Convite' abaixo!";
                    nextStepIcon = "🎉";
                  }

                  return (
                    <div style={{ 
                      background: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))", 
                      padding: "1.5rem", 
                      borderRadius: "1.5rem", 
                      fontSize: "0.9rem", 
                      color: "hsl(var(--fg))",
                      lineHeight: 1.5,
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem",
                      marginBottom: "2rem",
                      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)"
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                        <div style={{ fontWeight: 800, color: "hsl(var(--p))", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                          <span>📸 Progresso das Fotos:</span>
                        </div>
                        <div style={{ fontSize: "0.85rem", fontWeight: 700, color: progressPct === 100 ? "hsl(145 60% 50%)" : "hsl(var(--fg2))" }}>
                          {progressPct}% Concluído
                        </div>
                      </div>
                      
                      {/* Progress bar */}
                      <div style={{ width: "100%", height: "8px", borderRadius: "999px", background: "hsl(var(--border))", overflow: "hidden", position: "relative" }}>
                        <div style={{ 
                          height: "100%", 
                          width: `${progressPct}%`, 
                          background: progressPct === 100 ? "hsl(145 60% 50%)" : "linear-gradient(90deg, hsl(var(--p)), hsl(var(--s)))", 
                          borderRadius: "999px", 
                          transition: "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                          boxShadow: progressPct === 100 ? "0 0 10px hsl(145 60% 50% / 0.5)" : "none"
                        }} />
                      </div>

                      {/* Tracker guidance message */}
                      <div style={{ 
                        background: progressPct === 100 ? "hsl(145 60% 50% / 0.08)" : "hsl(var(--bg2))",
                        borderLeft: `4px solid ${progressPct === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))"}`,
                        padding: "0.85rem 1.15rem",
                        borderRadius: "0.5rem",
                        fontSize: "0.88rem",
                        fontWeight: 500,
                        color: "hsl(var(--fg))",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "0.5rem"
                      }}>
                        <span style={{ fontSize: "1.1rem", lineHeight: 1 }}>{nextStepIcon}</span>
                        <div>{nextStepMsg}</div>
                      </div>

                      {/* Photo Checklist */}
                      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
                        {[
                          { id: "uploads", label: `Mínimo de 4 Fotos (${uploadedCount}/4)`, done: uploadedCount >= 4 },
                          { id: "splash", label: "Foto da Capa", done: hasSplash },
                          { id: "bride", label: "Foto da Noiva", done: hasBride },
                          { id: "groom", label: "Foto do Noivo", done: hasGroom }
                        ].map(item => (
                          <div 
                            key={item.id} 
                            style={{ 
                              display: "flex", 
                              alignItems: "center", 
                              gap: "0.4rem", 
                              fontSize: "0.82rem", 
                              fontWeight: 600,
                              color: item.done ? "hsl(145 60% 45%)" : "hsl(var(--fg2))",
                              background: item.done ? "hsl(145 60% 50% / 0.08)" : "hsl(var(--card2))",
                              border: `1px solid ${item.done ? "hsl(145 60% 50% / 0.2)" : "hsl(var(--border))"}`,
                              padding: "0.35rem 0.75rem",
                              borderRadius: "999px",
                              transition: "all 0.2s"
                            }}
                          >
                            <span style={{ 
                              width: "12px", 
                              height: "12px", 
                              borderRadius: "50%", 
                              background: item.done ? "hsl(145 60% 50%)" : "transparent",
                              border: `1.5px solid ${item.done ? "hsl(145 60% 50%)" : "hsl(var(--fg2)/0.4)"}`,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "white",
                              fontSize: "8px",
                              fontWeight: 900
                            }}>
                              {item.done && "✓"}
                            </span>
                            <span>{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {photos.length < 1 ? (
                <div style={{ border: "2px dashed hsl(var(--border))", borderRadius: "2rem", padding: "4rem 2rem", textAlign: "center", background: "hsl(var(--card2)/0.5)", position: "relative" }}>
                  {uploading === "batch" ? (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                      <Loader2 className="anim-spin" size={40} style={{ color: "hsl(var(--p))" }} />
                      <div style={{ fontWeight: 700, fontSize: "1.1rem", color: "hsl(var(--p))" }}>
                        {uploadTotalFiles > 1 ? `A carregar foto ${uploadFileIndex} de ${uploadTotalFiles}` : "A carregar mídia..."}
                      </div>
                      {uploadProgress !== null && (
                        <div style={{ width: "200px", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem" }}>
                          <div style={{ width: "100%", height: "6px", borderRadius: "999px", background: "hsl(var(--border))", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${uploadProgress}%`, background: "linear-gradient(90deg, hsl(var(--p)), hsl(var(--s)))", borderRadius: "999px", transition: "width 0.25s ease" }} />
                          </div>
                          <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "hsl(var(--fg2))" }}>{uploadProgress}%</div>
                        </div>
                      )}
                      {uploadTotalFiles > 1 && (
                        <div style={{ display: "flex", gap: "0.35rem" }}>
                          {Array.from({ length: uploadTotalFiles }).map((_, i) => (
                            <div key={i} style={{ width: "8px", height: "8px", borderRadius: "50%", background: i < uploadFileIndex - 1 ? "hsl(var(--p))" : i === uploadFileIndex - 1 ? "hsl(var(--s))" : "hsl(var(--border))", transition: "background 0.3s" }} />
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <Upload size={40} style={{ margin: "0 auto 1.5rem", color: "hsl(var(--p))" }} />
                      <h3 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Selecionar Fotos</h3>
                      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem" }}>Pode selecionar várias fotos.</p>
                    </>
                  )}
                  <input type="file" multiple accept="image/*" onChange={handleBatchUpload} disabled={uploading === "batch"} style={{ position: "absolute", inset: 0, opacity: 0, cursor: uploading === "batch" ? "not-allowed" : "pointer" }} />
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "1rem" }}>
                  {photos.map((p, i) => (
                   <div key={i} style={{ position: "relative", aspectRatio: "4/5", borderRadius: "1rem", overflow: "hidden", border: "1px solid hsl(var(--border))", background: "black" }}>
                      {p.type === "video" ? (
                        <video src={p.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} muted />
                      ) : (
                        <img src={p.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
                      )}
                      <button onClick={() => removePhoto(i)} style={{ position: "absolute", top: "0.5rem", right: "0.5rem", background: "rgba(0,0,0,0.5)", color: "white", border: "none", borderRadius: "50%", width: "2rem", height: "2rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}><Trash2 size={12} /></button>
                      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "0.5rem", background: "linear-gradient(transparent, rgba(0,0,0,0.8))", display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
                        {(["bride", "groom", "splash", "gallery"] as PhotoRole[]).map(r => (
                          <button key={r} onClick={() => assignRole(i, r)} style={{ flex: 1, padding: "0.35rem 0.15rem", fontSize: "0.5rem", fontWeight: 800, borderRadius: "4px", border: "none", cursor: "pointer", background: p.role === r ? "hsl(var(--p))" : "rgba(255,255,255,0.2)", color: "white", textTransform: "uppercase", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
                            {r === "bride" ? "Noiva" : r === "groom" ? "Noivo" : r === "splash" ? "Capa" : "Par"}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div style={{ position: "relative", aspectRatio: "4/5", border: "2px dashed hsl(var(--border))", borderRadius: "1rem", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    {uploading === "batch" ? (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", padding: "0.5rem", textAlign: "center" }}>
                        <Loader2 className="anim-spin" size={22} color="hsl(var(--p))" />
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "hsl(var(--p))" }}>
                          {uploadTotalFiles > 1 ? `Foto ${uploadFileIndex} de ${uploadTotalFiles}` : "A carregar..."}
                        </div>
                        {uploadProgress !== null && (
                          <>
                            <div style={{ width: "80px", height: "4px", borderRadius: "999px", background: "hsl(var(--border))", overflow: "hidden" }}>
                              <div style={{ height: "100%", width: `${uploadProgress}%`, background: "hsl(var(--p))", borderRadius: "999px", transition: "width 0.2s" }} />
                            </div>
                            <div style={{ fontSize: "0.65rem", fontWeight: 600, color: "hsl(var(--fg2))" }}>{uploadProgress}%</div>
                          </>
                        )}
                      </div>
                    ) : <Plus size={20} />}
                    <input type="file" multiple accept="image/*" onChange={handleBatchUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
                  </div>
                </div>
              )}
            </div>

            {photos.length > 0 && (
              <div className="glass" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))" }}>Identificação Necessária</h4>
                {(["splash", "bride", "groom", "gallery"] as PhotoRole[]).map(r => {
                  const url = getRolePhoto(r);
                  return (
                    <div key={r} style={{ display: "flex", alignItems: "center", gap: "1rem", opacity: url ? 1 : 0.4 }}>
                      <div style={{ width: 50, height: 50, borderRadius: "0.75rem", overflow: "hidden", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
                        {url ? (
                          r === "video" ? <video src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Img size={16} /></div>}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{r === "splash" ? "Capa" : r === "bride" ? "Noiva" : r === "groom" ? "Noivo" : r === "video" ? "Vídeo" : "O Casal"}</div>
                        <div style={{ fontSize: "0.7rem", color: url ? "hsl(145 60% 50%)" : "hsl(var(--fg2))", fontWeight: 700 }}>{url ? "✓ Identificada" : "Pendente"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="onboarding-actions" style={{ marginTop: "2.5rem", display: "flex", justifyContent: "space-between", gap: "1rem" }}>
          {idx > 0 ? (
            <button className="btn btn-ghost" onClick={() => setStep(STEPS[idx - 1])} disabled={loading}><ChevronLeft size={18} /> Voltar</button>
          ) : <div />}

          <div style={{ display: "flex", gap: "0.75rem" }}>
            {/* Skip photos button — only on last step */}
            {step === "Fotos" && (
              <button
                type="button"
                className="btn btn-ghost"
                disabled={loading}
                onClick={handleComplete}
              >
                {loading ? <><Loader2 className="anim-spin" size={18} /> Criando...</> : "Adicionar depois"}
              </button>
            )}

            {idx < STEPS.length - 1 ? (
              <button className="btn btn-primary" style={{ color: "white" }} disabled={!canNext} onClick={() => setStep(STEPS[idx + 1])}>Próximo <ChevronRight size={18} /></button>
            ) : (
              <button className="btn btn-primary" style={{ color: "white" }} disabled={!canNext || loading} onClick={handleComplete}>
                {loading ? <><Loader2 className="anim-spin" size={18} /> Criando...</> : <><Send size={18} /> Criar Convite</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
