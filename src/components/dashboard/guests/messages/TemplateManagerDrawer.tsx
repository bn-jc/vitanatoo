"use client";
import { useState } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import { RECOMMENDATIONS_BY_TYPE } from "@/lib/whatsapp-templates";
import {
  DEFAULT_WA_TEMPLATE,
  DEFAULT_NUDGE_TEMPLATE,
  DEFAULT_INFO_TEMPLATE,
  type MessageTemplates,
  type TemplateField,
} from "@/lib/guests/messageTemplates";
import Portal from "@/components/ui/Portal";
import { fillCompanionsPlaceholder } from "@/lib/companion-names";

interface TemplateManagerDrawerProps {
  eventSlug: string;
  coupleNames?: string;
  onClose: () => void;
  templates: MessageTemplates;
  saving: boolean;
  onSave: (patch: Partial<MessageTemplates>) => Promise<boolean>;
  /** Which message to open on (e.g. the one the current list gets). */
  initialField?: TemplateField;
}

const FIELD_TABS: { field: TemplateField; label: string; icon: string }[] = [
  { field: "waTemplate", label: "Convite Inicial", icon: "📩" },
  { field: "nudgeTemplate", label: "Lembrete", icon: "⏰" },
  { field: "infoTemplate", label: "Confirmados", icon: "🎉" },
];

const DEFAULT_BY_FIELD: MessageTemplates = {
  waTemplate: DEFAULT_WA_TEMPLATE,
  nudgeTemplate: DEFAULT_NUDGE_TEMPLATE,
  infoTemplate: DEFAULT_INFO_TEMPLATE,
};

/**
 * Editing is always unambiguous here: each of the 3 templates has its own
 * explicit tab, instead of the old drawer which silently edited whichever
 * template matched the list filter you happened to have open.
 */
/**
 * The caller mounts this only while the drawer is open (`{show && <TemplateManagerDrawer .../>}`)
 * so each open starts a fresh component instance — drafts naturally seed from
 * the current templates without an effect syncing state from props.
 */
export default function TemplateManagerDrawer({
  eventSlug,
  coupleNames = "João & Maria",
  onClose,
  templates,
  saving,
  onSave,
  initialField = "waTemplate",
}: TemplateManagerDrawerProps) {
  const [activeField, setActiveField] = useState<TemplateField>(initialField);
  const [drafts, setDrafts] = useState<MessageTemplates>(templates);
  const [wizardCategory, setWizardCategory] = useState("formal");
  const [wizardTemplateIndex, setWizardTemplateIndex] = useState(0);

  const activeTemplate = drafts[activeField];
  const setActiveTemplate = (text: string) => setDrafts((prev) => ({ ...prev, [activeField]: text }));
  const hasChanges = FIELD_TABS.some((t) => drafts[t.field] !== templates[t.field]);
  const isActiveDefault = activeTemplate === DEFAULT_BY_FIELD[activeField];

  // A missing {{link}} means guests can't actually reach the invitation, so
  // that check is a hard warning; missing {{nome}}/{{casal}} only cost personalization.
  const missingLink = !activeTemplate.includes("{{link}}");
  const softlyMissing = [
    !activeTemplate.includes("{{nome}}") && "o nome do convidado",
    !activeTemplate.includes("{{casal}}") && "a assinatura do casal",
  ].filter((x): x is string => !!x);

  const activeRecs = RECOMMENDATIONS_BY_TYPE[activeField] || RECOMMENDATIONS_BY_TYPE.waTemplate;
  const catObj = activeRecs.find((c) => c.id === wizardCategory) || activeRecs[0];
  const currentSuggestion = catObj.templates[wizardTemplateIndex] || catObj.templates[0];
  const previewName = "Maria Silva";
  const previewLink =
    typeof window !== "undefined" ? `${window.location.origin}/${eventSlug}/maria-silva` : `/${eventSlug}/maria-silva`;
  const previewText = fillCompanionsPlaceholder(
    currentSuggestion
      .replace(/\{\{nome\}\}/g, previewName)
      .replace(/\{\{link\}\}/g, previewLink)
      .replace(/\{\{casal\}\}/g, coupleNames),
    JSON.stringify(["Rui", "Sara"]),
  );

  const handleSave = async () => {
    const patch: Partial<MessageTemplates> = {};
    FIELD_TABS.forEach((t) => {
      if (drafts[t.field] !== templates[t.field]) patch[t.field] = drafts[t.field];
    });
    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }
    const ok = await onSave(patch);
    if (ok) onClose();
  };

  return (
    <Portal>
      <div
        style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          style={{
            width: "100%", maxWidth: 720, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))",
            borderRadius: "2rem 2rem 0 0", padding: "2rem", maxHeight: "90vh", overflowY: "auto",
            display: "flex", flexDirection: "column", gap: "1.5rem", boxShadow: "0 -20px 60px rgba(0,0,0,0.3)",
            animation: "drawerSlideUp 0.3s cubic-bezier(0.4,0,0.2,1) both",
          }}
        >
          <div style={{ width: 40, height: 4, background: "hsl(var(--border))", borderRadius: 999, alignSelf: "center", marginTop: "-0.5rem" }} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <MessageSquare size={18} style={{ color: "hsl(var(--p))" }} />
              <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1rem" }}>Modelos de Mensagem</h4>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{ background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", borderRadius: "50%", width: "2.25rem", height: "2.25rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--fg2))" }}
            >
              ✕
            </button>
          </div>

          {/* Field tabs */}
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {FIELD_TABS.map((t) => {
              const isActive = activeField === t.field;
              const changed = drafts[t.field] !== templates[t.field];
              return (
                <button
                  key={t.field}
                  type="button"
                  onClick={() => {
                    setActiveField(t.field);
                    setWizardCategory("formal");
                    setWizardTemplateIndex(0);
                  }}
                  style={{
                    flex: 1, padding: "0.6rem 0.5rem", borderRadius: "0.85rem", border: isActive ? "1.5px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                    background: isActive ? "hsl(var(--p)/0.08)" : "hsl(var(--card))", color: isActive ? "hsl(var(--p))" : "hsl(var(--fg))",
                    fontSize: "0.78rem", fontWeight: 700, cursor: "pointer", position: "relative",
                  }}
                >
                  {t.icon} {t.label}
                  {changed && <span style={{ position: "absolute", top: 4, right: 6, width: 6, height: 6, borderRadius: "50%", background: "hsl(45 90% 50%)" }} />}
                </button>
              );
            })}
          </div>

          {/* AI Recommender */}
          <div style={{ background: "hsl(var(--bg2))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem", padding: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem", color: "hsl(var(--p))" }}>
                <span>🪄</span> Assistente Inteligente
              </span>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto", paddingBottom: "0.5rem", marginBottom: "1rem" }} className="no-scrollbar">
              {activeRecs.map((cat) => {
                const isSel = catObj.id === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setWizardCategory(cat.id);
                      setWizardTemplateIndex(0);
                    }}
                    style={{
                      background: isSel ? "hsl(var(--fg))" : "hsl(var(--card))", color: isSel ? "hsl(var(--bg))" : "hsl(var(--fg))",
                      border: "1px solid " + (isSel ? "hsl(var(--fg))" : "hsl(var(--border))"), borderRadius: "2rem", padding: "0.4rem 0.8rem",
                      fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.3rem", whiteSpace: "nowrap",
                    }}
                  >
                    <span>{cat.icon}</span> <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
            <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1rem", padding: "1rem", marginBottom: "0.75rem" }}>
              <div style={{ fontSize: "0.65rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>
                Pré-visualização
              </div>
              <div style={{ background: "hsl(var(--border)/0.2)", maxWidth: "90%", padding: "0.75rem 1rem", borderRadius: "0.75rem 0.75rem 0.75rem 0", fontSize: "0.8rem", lineHeight: 1.4, color: "hsl(var(--fg))", border: "1px solid hsl(var(--border)/0.5)" }}>
                {previewText.split("\n").map((line, idx) => {
                  const parts = line.split(/\*(.*?)\*/g);
                  return <div key={idx}>{parts.map((part, pIdx) => (pIdx % 2 === 1 ? <strong key={pIdx}>{part}</strong> : part))}</div>;
                })}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                {catObj.templates.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setWizardTemplateIndex(idx)}
                    style={{ border: "none", background: wizardTemplateIndex === idx ? "hsl(var(--p))" : "hsl(var(--border))", width: "2rem", height: "0.4rem", borderRadius: "1rem", cursor: "pointer", padding: 0 }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                {catObj.templates.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setWizardTemplateIndex((prev) => (prev + 1) % catObj.templates.length)}
                    style={{ background: "transparent", border: "none", color: "hsl(var(--fg))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.25rem" }}
                  >
                    🔄 Outra
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTemplate(currentSuggestion)}
                  style={{ background: "#25D366", color: "#fff", border: "none", borderRadius: "0.5rem", padding: "0.4rem 0.8rem", fontSize: "0.72rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.3rem" }}
                >
                  🪄 Usar Este
                </button>
              </div>
            </div>
          </div>

          {/* Manual editor */}
          <div className="field" style={{ margin: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
              <label className="label">Texto de {FIELD_TABS.find((t) => t.field === activeField)?.label}</label>
              {!isActiveDefault && (
                <button
                  type="button"
                  onClick={() => setActiveTemplate(DEFAULT_BY_FIELD[activeField])}
                  style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}
                >
                  ↺ Restaurar padrão
                </button>
              )}
            </div>
            <textarea
              className="input"
              rows={4}
              style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
              value={activeTemplate}
              onChange={(e) => setActiveTemplate(e.target.value)}
            />
          </div>

          {missingLink && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 0.9rem", borderRadius: "0.75rem", background: "hsl(0 70% 50%/0.1)", border: "1px solid hsl(0 70% 50%/0.3)", color: "hsl(0 70% 40%)", fontSize: "0.78rem", fontWeight: 600 }}>
              ⚠️ Falta o {"{{link}}"} — sem ele os convidados não conseguem aceder ao convite.
            </div>
          )}
          {!missingLink && softlyMissing.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 0.9rem", borderRadius: "0.75rem", background: "hsl(45 90% 50%/0.1)", border: "1px solid hsl(45 90% 50%/0.3)", color: "hsl(45 90% 32%)", fontSize: "0.78rem", fontWeight: 600 }}>
              💡 Este modelo fica sem {softlyMissing.join(" e ")} — menos pessoal, mas ainda funciona.
            </div>
          )}

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
            {[{ label: "+ Nome", suffix: " {{nome}}" }, { label: "+ Link", suffix: " {{link}}" }, { label: "+ Casal", suffix: " {{casal}}" }, { label: "+ Acompanhantes", suffix: " {{acompanhantes}}" }].map(({ label, suffix }) => (
              <button
                key={suffix}
                type="button"
                className="btn btn-ghost"
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
                onClick={() => setActiveTemplate(activeTemplate + suffix)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn btn-primary"
            style={{ color: "white", width: "100%", marginTop: "0.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
          >
            {saving && <Loader2 className="spin" size={16} />}
            {hasChanges ? "✓ Guardar Alterações" : "✓ Fechar"}
          </button>
        </div>
      </div>
    </Portal>
  );
}
