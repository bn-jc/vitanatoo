"use client";
import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, ChevronLeft, ChevronRight, Send, Loader2 } from "lucide-react";
import { createInvitation } from "@/lib/invitations";
import { resolveStartingTemplateId } from "@/lib/templates";
import { templateStart } from "@/lib/template-setup";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";
import BirthdayStep from "./BirthdayStep";
import CoupleStep, { coupleStepComplete, type WeddingWizardForm } from "./wizard/CoupleStep";
import VisualStep from "./wizard/VisualStep";
import { galleryPhotos, rolePhotoUrl, type PhotoRole } from "./wizard/wizard-photos";
import { useWizardUploads } from "@/hooks/onboarding/useWizardUploads";

const STEPS = ["Casal", "Visual"] as const;
type Step = typeof STEPS[number];
const STEP_TITLES: Record<Step, string> = {
  Casal: "Sobre o Casal",
  Visual: "Visual do Convite",
};

/**
 * The 2-step "create an invitation" wizard (couple/date, then template +
 * photos/music). Used by two hosts with different gating: the one-time
 * install wizard at `/onboarding` (only reachable while the owner has zero
 * invitations), and `/dashboard/new` (reachable any time, for adding a
 * further invitation — e.g. a second day of the wedding). This component
 * itself has no opinion on who's allowed to see it; that's each host's job.
 */
export default function InvitationWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error } = useToast();
  const prefillBride = searchParams.get("bride") || "";
  const prefillGroom = searchParams.get("groom") || "";
  const prefillDate  = searchParams.get("date")  || "";

  // What's being celebrated: `?tipo=aniversario` opens straight on the birthday form.
  const [kind, setKind] = useState<"wedding" | "birthday">(() => searchParams.get("tipo") === "aniversario" ? "birthday" : "wedding");
  const [step, setStep] = useState<Step>("Casal");
  const [loading, setLoading] = useState(false);
  // `?template=<id>` preselects a template, e.g. from "Usar este Template" in the /templates gallery.
  const [templateId, setTemplateId] = useState(() => resolveStartingTemplateId(searchParams.get("template")));

  const [form, setForm] = useState<WeddingWizardForm>({
    brideName: prefillBride,
    groomName: prefillGroom,
    brideFather: "",
    brideMother: "",
    groomFather: "",
    groomMother: "",
    eventDate: prefillDate,
    musicUrl: ""
  });
  const [showParents, setShowParents] = useState(false);
  const uploads = useWizardUploads(error, (musicUrl) => setForm(p => ({ ...p, musicUrl })));
  const idx = STEPS.indexOf(step);

  const getRolePhoto = (role: PhotoRole) => rolePhotoUrl(uploads.photos, role);

  const handleComplete = async () => {
    setLoading(true);
    const gallery = galleryPhotos(uploads.photos);
    try {
      const inv = await createInvitation({
        title: `${form.groomName} & ${form.brideName}`,
        ...form,
        ...templateStart(templateId),
        status: 'PUBLISHED',
        brideImage: getRolePhoto("bride"),
        groomImage: getRolePhoto("groom"),
        splashImage: getRolePhoto("splash"),
        galleryImages: gallery,
        storyImage: getRolePhoto("gallery") || gallery[0]?.url || "",
        showVideo: false,
        showGallery: gallery.length > 0,
      });
      if (inv) {
        router.push(`/dashboard/${inv.id}?created=true`);
      } else {
        setLoading(false);
      }
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao criar convite");
      setLoading(false);
    }
  };

  const canNext = step === "Casal"
    ? coupleStepComplete(form)
    : true; // Visual step is always skippable (photos/music are optional)

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div className="mesh-bg" />

      {/* Logo */}
      <Link href="/dashboard" className="brand anim-up" style={{ marginBottom: "2rem" }}>
        <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
        <span className="brand-name">Vitana.rsvp</span>
      </Link>

      {/* Step progress */}
      {kind === "wedding" && <div className="onb-progress anim-up anim-up-d1" style={{ width: "100%", maxWidth: 640 }}>
        <div className="onb-progress-top">
          <span className="onb-progress-step">Passo {idx + 1} de {STEPS.length}</span>
          <span className="onb-progress-title">{STEP_TITLES[step]}</span>
        </div>
        <div className="onb-progress-track">
          <div className="onb-progress-fill" style={{ width: `${((idx + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>}

      {/* Card */}
      <div key={step} className="auth-card anim-up anim-up-d2 glow" style={{ maxWidth: step === "Visual" ? 900 : 640, width: "100%", marginTop: "1.75rem", position: "relative" }}>

        {/* What's being celebrated — only before the wedding's second step */}
        {step === "Casal" && (
          <div role="radiogroup" aria-label="O que vão celebrar?" style={{ display: "flex", gap: "0.5rem", marginBottom: "1.75rem", flexWrap: "wrap" }}>
            {([["wedding", "💍 Casamento"], ["birthday", "🎂 Aniversário"]] as const).map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} disabled={loading}
                className={`btn ${kind === k ? "btn-primary" : "btn-ghost"}`}
                style={{ padding: "0.55rem 1.1rem", color: kind === k ? "white" : undefined }}
                onClick={() => setKind(k)}>{label}</button>
            ))}
          </div>
        )}

        {kind === "birthday" && <BirthdayStep />}

        {kind === "wedding" && <>
        {step === "Casal" && <CoupleStep form={form} setForm={setForm} showParents={showParents} setShowParents={setShowParents} />}

        {step === "Visual" && (
          <VisualStep
            form={form}
            onRemoveMusic={() => setForm(p => ({ ...p, musicUrl: "" }))}
            templateId={templateId}
            setTemplateId={setTemplateId}
            uploads={uploads}
          />
        )}

        {/* Actions */}
        <div className="onboarding-actions" style={{ marginTop: "2.5rem", display: "flex", justifyContent: "space-between", gap: "1rem" }}>
          {idx > 0 ? (
            <button className="btn btn-ghost" onClick={() => setStep(STEPS[idx - 1])} disabled={loading}><ChevronLeft size={18} /> Voltar</button>
          ) : <div />}

          <div style={{ display: "flex", gap: "0.75rem" }}>
            {/* Skip photos/music button — only on the final step */}
            {step === "Visual" && (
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
        </>}
      </div>
    </main>
  );
}
