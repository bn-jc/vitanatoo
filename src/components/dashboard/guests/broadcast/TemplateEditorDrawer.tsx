"use client";
import type { Dispatch, SetStateAction } from "react";
import { MessageSquare } from "lucide-react";
import { generateSlugPath } from "@/lib/slug";
import { RECOMMENDATIONS_BY_TYPE } from "@/lib/whatsapp-templates";
import type { BroadcastFilter } from "@/lib/exportMassSendingCsv";
import type { Guest } from "@/lib/invitations";

interface TemplateEditorDrawerProps {
  show: boolean;
  onClose: () => void;
  invitationId: string;
  broadcastFilter: BroadcastFilter;
  currentGuest: Guest | null;
  wizardCategory: string;
  setWizardCategory: Dispatch<SetStateAction<string>>;
  wizardTemplateIndex: number;
  setWizardTemplateIndex: Dispatch<SetStateAction<number>>;
  waTemplate: string;
  setWaTemplate: (t: string) => void;
  nudgeTemplate: string;
  setNudgeTemplate: (t: string) => void;
  infoTemplate: string;
  setInfoTemplate: (t: string) => void;
  onTemplateApplied: () => void;
}

export default function TemplateEditorDrawer({
  show,
  onClose,
  invitationId,
  broadcastFilter,
  currentGuest,
  wizardCategory,
  setWizardCategory,
  wizardTemplateIndex,
  setWizardTemplateIndex,
  waTemplate,
  setWaTemplate,
  nudgeTemplate,
  setNudgeTemplate,
  infoTemplate,
  setInfoTemplate,
  onTemplateApplied,
}: TemplateEditorDrawerProps) {
  if (!show) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 300,
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 720,
          background: "hsl(var(--card))",
          border: "1px solid hsl(var(--border))",
          borderRadius: "2rem 2rem 0 0",
          padding: "2rem",
          maxHeight: "90vh",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
          boxShadow: "0 -20px 60px rgba(0,0,0,0.3)",
          animation: "drawerSlideUp 0.3s cubic-bezier(0.4,0,0.2,1) both",
        }}
      >
        <div
          style={{
            width: 40,
            height: 4,
            background: "hsl(var(--border))",
            borderRadius: 999,
            alignSelf: "center",
            marginTop: "-0.5rem",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <MessageSquare size={18} style={{ color: "hsl(var(--p))" }} />
            <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1rem" }}>
              Modelo de Mensagem Ativo
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "hsl(var(--card2))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "50%",
              width: "2.25rem",
              height: "2.25rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "hsl(var(--fg2))",
            }}
          >
            ✕
          </button>
        </div>

        {/* AI Recommender */}
        {(() => {
          const activeRecs =
            RECOMMENDATIONS_BY_TYPE[broadcastFilter] || RECOMMENDATIONS_BY_TYPE.NOT_SENT;
          const catObj = activeRecs.find((c) => c.id === wizardCategory) || activeRecs[0];
          const currentTemplate = catObj.templates[wizardTemplateIndex] || catObj.templates[0];
          const previewGuestName = currentGuest?.name || "Maria Silva";
          const previewGuestPath = currentGuest
            ? generateSlugPath(invitationId, currentGuest.id)
            : null;
          const previewGuestLink = previewGuestPath
            ? `${
                typeof window !== "undefined" ? window.location.origin : "vitanatoo.rsvp"
              }${previewGuestPath}`
            : "vitanatoo.rsvp/convite/exemplo";
          const previewText = currentTemplate
            .replace(/\{\{nome\}\}/g, previewGuestName)
            .replace(/\{\{link\}\}/g, previewGuestLink);

          return (
            <div
              style={{
                background: "hsl(var(--bg2))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.25rem",
                padding: "1.25rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.75rem",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    color: "hsl(var(--p))",
                  }}
                >
                  <span>🪄</span> Assistente Inteligente
                </span>
                <span
                  style={{
                    background:
                      "linear-gradient(135deg, hsl(145 60% 50% / 0.15) 0%, hsl(145 60% 50% / 0.05) 100%)",
                    color: "hsl(145 60% 50%)",
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    padding: "0.15rem 0.5rem",
                    borderRadius: "2rem",
                    border: "1px solid hsl(145 60% 50% / 0.2)",
                  }}
                >
                  Recomendado
                </span>
              </div>
              {/* Tone Pills */}
              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  overflowX: "auto",
                  paddingBottom: "0.5rem",
                  marginBottom: "1rem",
                }}
                className="no-scrollbar"
              >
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
                        background: isSel ? "hsl(var(--fg))" : "hsl(var(--card))",
                        color: isSel ? "hsl(var(--bg))" : "hsl(var(--fg))",
                        border:
                          "1px solid " + (isSel ? "hsl(var(--fg))" : "hsl(var(--border))"),
                        borderRadius: "2rem",
                        padding: "0.4rem 0.8rem",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.3rem",
                        whiteSpace: "nowrap",
                        transition: "all 0.2s",
                      }}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
              {/* WA Bubble preview */}
              <div
                style={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "1rem",
                  padding: "1rem",
                  marginBottom: "0.75rem",
                }}
              >
                <div
                  style={{
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    color: "hsl(var(--fg2))",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    marginBottom: "0.5rem",
                  }}
                >
                  Pré-visualização WhatsApp
                </div>
                <div
                  style={{
                    background: "hsl(var(--border)/0.2)",
                    alignSelf: "flex-start",
                    maxWidth: "90%",
                    padding: "0.75rem 1rem",
                    borderRadius: "0.75rem 0.75rem 0.75rem 0",
                    fontSize: "0.8rem",
                    lineHeight: 1.4,
                    color: "hsl(var(--fg))",
                    border: "1px solid hsl(var(--border)/0.5)",
                  }}
                >
                  {previewText.split("\n").map((line, idx) => {
                    const parts = line.split(/\*(.*?)\*/g);
                    return (
                      <div key={idx}>
                        {parts.map((part, pIdx) =>
                          pIdx % 2 === 1 ? <strong key={pIdx}>{part}</strong> : part
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Controls */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <div style={{ display: "flex", gap: "0.3rem" }}>
                  {catObj.templates.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setWizardTemplateIndex(idx)}
                      style={{
                        border: "none",
                        background:
                          wizardTemplateIndex === idx
                            ? "hsl(var(--p))"
                            : "hsl(var(--border))",
                        width: "2rem",
                        height: "0.4rem",
                        borderRadius: "1rem",
                        cursor: "pointer",
                        padding: 0,
                        transition: "all 0.2s",
                      }}
                    />
                  ))}
                </div>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  {catObj.templates.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setWizardTemplateIndex((prev) => (prev + 1) % catObj.templates.length)
                      }
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "hsl(var(--fg))",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.25rem",
                      }}
                    >
                      🔄 Outra
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL")
                        setWaTemplate(currentTemplate);
                      else if (broadcastFilter === "NUDGE") setNudgeTemplate(currentTemplate);
                      else setInfoTemplate(currentTemplate);
                      onTemplateApplied();
                    }}
                    style={{
                      background: "#25D366",
                      color: "#fff",
                      border: "none",
                      borderRadius: "0.5rem",
                      padding: "0.4rem 0.8rem",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      boxShadow: "0 2px 8px rgba(37,211,102,0.2)",
                      transition: "all 0.2s",
                    }}
                  >
                    🪄 Usar Este
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Manual editor */}
        <div className="field" style={{ margin: 0 }}>
          <label className="label">
            {broadcastFilter === "NOT_SENT"
              ? "Texto do Convite Inicial"
              : broadcastFilter === "NUDGE"
              ? "Texto do Lembrete de Presença"
              : broadcastFilter === "CONFIRMED"
              ? "Texto da Mensagem de Informação"
              : "Texto do Convite Inicial"}
          </label>
          <textarea
            className="input"
            rows={4}
            style={{
              borderRadius: "1rem",
              width: "100%",
              fontFamily: "var(--font)",
              resize: "vertical",
              boxSizing: "border-box",
            }}
            value={
              broadcastFilter === "NOT_SENT"
                ? waTemplate
                : broadcastFilter === "NUDGE"
                ? nudgeTemplate
                : broadcastFilter === "CONFIRMED"
                ? infoTemplate
                : waTemplate
            }
            onChange={(e) => {
              const val = e.target.value;
              if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL")
                setWaTemplate(val);
              else if (broadcastFilter === "NUDGE") setNudgeTemplate(val);
              else setInfoTemplate(val);
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <span
            style={{
              fontSize: "0.72rem",
              color: "hsl(var(--fg2))",
              fontWeight: 500,
            }}
          >
            Inserir:
          </span>
          {[
            { label: "+ Nome", suffix: " {{nome}}" },
            { label: "+ Link", suffix: " {{link}}" },
          ].map(({ label, suffix }) => (
            <button
              key={suffix}
              type="button"
              className="btn btn-ghost"
              style={{
                padding: "0.4rem 0.8rem",
                fontSize: "0.75rem",
                borderRadius: "999px",
              }}
              onClick={() => {
                const val =
                  broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL"
                    ? waTemplate
                    : broadcastFilter === "NUDGE"
                    ? nudgeTemplate
                    : infoTemplate;
                if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL")
                  setWaTemplate(val + suffix);
                else if (broadcastFilter === "NUDGE") setNudgeTemplate(val + suffix);
                else setInfoTemplate(val + suffix);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn btn-primary"
          style={{ color: "white", width: "100%", marginTop: "0.5rem" }}
        >
          ✓ Confirmar e Fechar
        </button>
      </div>
    </div>
  );
}
