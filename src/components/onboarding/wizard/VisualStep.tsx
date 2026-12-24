"use client";
import { Check, Eye } from "lucide-react";
import TemplateMiniPreview from "@/components/templates/TemplateMiniPreview";
import { templatesFor } from "@/lib/templates";
import { formatDate } from "@/lib/date-utils";
import type { WeddingWizardForm } from "./CoupleStep";
import type { useWizardUploads } from "@/hooks/onboarding/useWizardUploads";
import PhotoProgressCard from "./PhotoProgressCard";
import PhotoUploader from "./PhotoUploader";
import PhotoRolesSummary from "./PhotoRolesSummary";
import MusicPicker from "./MusicPicker";

function formatEventDate(dateStr: string): string {
  // Local midnight, so the picked calendar day shows as-is in any timezone.
  return dateStr ? formatDate(`${dateStr}T00:00:00`) : formatDate(null);
  }

  interface VisualStepProps {
    form: WeddingWizardForm;
    onRemoveMusic: () => void;
    templateId: string;
    setTemplateId: (id: string) => void;
    uploads: ReturnType<typeof useWizardUploads>;
  }

  /** The wedding wizard's second step: the template, with a preview, then photos and music (all optional). */
  export default function VisualStep({ form, onRemoveMusic, templateId, setTemplateId, uploads }: VisualStepProps) {
    const { photos } = uploads;
    const weddingTemplates = templatesFor("wedding");
    const previewTemplate = weddingTemplates.find(x => x.id === templateId) || weddingTemplates[0];

  return (
    <>
      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>O Visual do Convite 🎨</h2>
        <p style={{ color: "hsl(var(--fg2))" }}>Escolha um template e adicione fotos — pode mudar tudo mais tarde no painel.</p>
      </div>

      {/* Template picker + live preview */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "2.5rem", marginBottom: "2.5rem" }} className="invite-hero">
        <div>
          <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))", marginBottom: "0.85rem" }}>Template</h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(85px, 1fr))", gap: "0.75rem" }}>
            {weddingTemplates.map(t => (
              <button key={t.id} onClick={() => setTemplateId(t.id)}
                style={{ position: "relative", border: `2px solid ${templateId === t.id ? t.colors.primary : "hsl(var(--border))"}`, borderRadius: "1rem", overflow: "hidden", cursor: "pointer", padding: 0, background: "none", transition: "all 0.2s", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
                <div style={{ height: 64, position: "relative", overflow: "hidden" }}>
                  <TemplateMiniPreview template={t} names="" date="" scale={0.36} />
                  {templateId === t.id && (
                    <div style={{ position: "absolute", top: "0.3rem", right: "0.3rem", width: "1rem", height: "1rem", borderRadius: "50%", background: t.colors.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Check size={10} color="white" />
                    </div>
                  )}
                </div>
                <div style={{ padding: "0.4rem", background: "hsl(var(--card2))", fontSize: "0.7rem", fontWeight: 700, textAlign: "center", color: "hsl(var(--fg))" }}>{t.name.split(' ')[0]}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="glass" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", border: `1px solid hsl(var(--p)/0.2)` }}>
          <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))", display: "flex", alignItems: "center", gap: "0.5rem" }}><Eye size={14} /> Pré-visualização</h4>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ width: "100%", aspectRatio: "4/5", borderRadius: "1rem", border: `1px solid ${previewTemplate.colors.primary}20`, position: "relative", overflow: "hidden" }}>
              <TemplateMiniPreview
                template={previewTemplate}
                names={`${form.brideName || "Noiva"} & ${form.groomName || "Noivo"}`}
                date={formatEventDate(form.eventDate)}
              />
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5, color: "hsl(var(--fg2))" }}><strong style={{ color: "hsl(var(--fg))" }}>{previewTemplate.name}.</strong> {previewTemplate.about}</p>
          </div>
        </div>
      </div>

      {/* Photos */}
      <div style={{ display: "grid", gridTemplateColumns: photos.length > 0 ? "1fr 320px" : "1fr", gap: "2.5rem" }} className="invite-hero">
        <div>
          <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))", marginBottom: "0.85rem" }}>Fotos</h4>
          <PhotoProgressCard photos={photos} />

          <PhotoUploader photos={photos} upload={uploads.state} onUpload={uploads.uploadPhotos} onRemove={uploads.removePhoto} onAssignRole={uploads.assignRole} />
        </div>

        {photos.length > 0 && <PhotoRolesSummary photos={photos} />}
      </div>

      {/* Music */}
      <MusicPicker musicUrl={form.musicUrl} upload={uploads.state} onUpload={uploads.uploadMusic} onRemove={onRemoveMusic} />
    </>
  );
}
