"use client";
import React, { useRef } from "react";
import { X, Upload, Loader2 } from "lucide-react";
import Portal from "@/components/ui/Portal";
import GuestPhoneNumbers from "@/components/dashboard/guests/GuestPhoneNumbers";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import { companionsLine } from "@/lib/companion-names";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";

export interface ImportPreview {
  show: boolean;
  guests: Array<{
    id?: string;
    name: string;
    phone: string;
    /** "Telefone 2" when the file has that column. */
    secondPhone?: string;
    count: number;
    tableName: string;
    message: string;
    /** "Vêm" when the file has that column; null = everyone. */
    attendingCount?: number | null;
    /** "Acompanhantes" when the file has that column. */
    companionNames?: string[];
    groupName?: string;
  }>;
  fileName: string;
  errors: string[];
  warnings: string[];
}

interface BulkImportModalProps {
  importPreview: ImportPreview | null;
  importing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function BulkImportModal({
  importPreview,
  importing,
  onConfirm,
  onCancel,
}: BulkImportModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, !!importPreview?.show, importing ? undefined : onCancel);
  if (!importPreview || !importPreview.show) return null;
  // Only files with a "Grupo" column carry groupName at all.
  const showGroups = importPreview.guests.some((g) => g.groupName !== undefined);

  const updateCount = importPreview.guests.filter((g) => g.id).length;
  const createCount = importPreview.guests.length - updateCount;

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !importing) onCancel();
        }}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.8)",
          backdropFilter: "blur(16px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 350,
          padding: "2rem 1rem",
          overflowY: "auto",
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-import-title"
          tabIndex={-1}
          className="auth-card modal-container anim-up"
          style={{
            outline: "none",
            width: "100%",
            maxWidth: 650,
            background:
              "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
            border: "1px solid hsl(var(--border))",
            boxShadow:
              "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
            borderRadius: "2rem",
            padding: "2.5rem",
            display: "flex",
            flexDirection: "column",
            maxHeight: "90vh",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1.5rem",
            }}
          >
            <div>
              <h2
                id="bulk-import-title"
                style={{
                  fontSize: "1.4rem",
                  fontWeight: 700,
                  fontFamily: "var(--serif)",
                  margin: 0,
                }}
              >
                Pré-visualização da Importação
              </h2>
              <p
                style={{
                  color: "hsl(var(--fg2))",
                  fontSize: "0.82rem",
                  margin: "0.25rem 0 0 0",
                }}
              >
                Ficheiro:{" "}
                <strong>{importPreview.fileName}</strong> (
                {createCount > 0 && `${createCount} novo${createCount === 1 ? "" : "s"}`}
                {createCount > 0 && updateCount > 0 && ", "}
                {updateCount > 0 && `${updateCount} atualizado${updateCount === 1 ? "" : "s"}`}
                )
              </p>
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={onCancel}
              aria-label="Fechar"
              className="btn btn-ghost"
              style={{
                padding: "0.4rem",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "2.25rem",
                height: "2.25rem",
                opacity: importing ? 0.5 : 1,
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Validation Errors */}
          {importPreview.errors.length > 0 && (
            <div
              style={{
                background: "hsl(0 80% 50% / 0.08)",
                border: "1px solid hsl(0 80% 50% / 0.2)",
                borderRadius: "1rem",
                padding: "1rem 1.25rem",
                marginBottom: "1.5rem",
                color: "hsl(var(--error))",
                fontSize: "0.85rem",
                maxHeight: "150px",
                overflowY: "auto",
              }}
            >
              <strong style={{ display: "block", marginBottom: "0.5rem" }}>
                Não é possível importar a lista devido aos seguintes erros:
              </strong>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem",
                }}
              >
                {importPreview.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Preview Table */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              minHeight: "150px",
              border: "1px solid hsl(var(--border))",
              borderRadius: "1rem",
              background: "hsl(var(--bg2)/0.5)",
              marginBottom: "1.5rem",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.85rem",
                textAlign: "left",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "hsl(var(--card2))",
                    borderBottom: "1px solid hsl(var(--border))",
                    position: "sticky",
                    top: 0,
                  }}
                >
                  <th
                    style={{
                      padding: "0.75rem 1rem",
                      fontWeight: 700,
                      color: "hsl(var(--fg2))",
                      width: "90px",
                    }}
                  >
                    Ação
                  </th>
                  <th
                    style={{
                      padding: "0.75rem 1rem",
                      fontWeight: 700,
                      color: "hsl(var(--fg2))",
                    }}
                  >
                    Nome
                  </th>
                  <th
                    style={{
                      padding: "0.75rem 1rem",
                      fontWeight: 700,
                      color: "hsl(var(--fg2))",
                    }}
                  >
                    Telemóvel
                  </th>
                  <th
                    style={{
                      padding: "0.75rem 1rem",
                      fontWeight: 700,
                      color: "hsl(var(--fg2))",
                      width: "70px",
                    }}
                  >
                    Pax
                  </th>
                  <th
                    style={{
                      padding: "0.75rem 1rem",
                      fontWeight: 700,
                      color: "hsl(var(--fg2))",
                    }}
                  >
                    Mesa
                  </th>
                  {showGroups && (
                    <th
                      style={{
                        padding: "0.75rem 1rem",
                        fontWeight: 700,
                        color: "hsl(var(--fg2))",
                      }}
                    >
                      Grupo
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {importPreview.guests.map((g, idx) => (
                  <tr
                    key={idx}
                    style={{ borderBottom: "1px solid hsl(var(--border)/0.5)" }}
                  >
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.15rem 0.5rem",
                          borderRadius: "0.5rem",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          background: g.id ? "hsl(200 70% 50% / 0.12)" : "hsl(145 60% 50% / 0.12)",
                          color: g.id ? "hsl(200 70% 45%)" : "hsl(var(--ok))",
                        }}
                      >
                        {g.id ? "Atualizar" : "Novo"}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 600 }}>
                      {g.name}
                      {!!g.companionNames?.length && (
                        <div data-testid="import-preview-companions" style={{ fontSize: "0.78rem", fontWeight: 400, color: "hsl(var(--fg2))", marginTop: "0.15rem", overflowWrap: "anywhere" }}>
                          {companionsLine(JSON.stringify(g.companionNames))}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "0.75rem 1rem",
                        color: "hsl(var(--fg2))",
                      }}
                    >
                      <GuestPhoneNumbers guest={g} none="—" />
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.15rem 0.5rem",
                          borderRadius: "0.5rem",
                          background: "hsl(var(--card2))",
                          fontWeight: 700,
                        }}
                      >
                        {isComingWithFewer(g) ? `${peopleComing(g)} de ${g.count}` : g.count}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "0.75rem 1rem",
                        color: "hsl(var(--p))",
                        fontWeight: 600,
                      }}
                    >
                      {g.tableName || "—"}
                    </td>
                    {showGroups && (
                      <td
                        style={{
                          padding: "0.75rem 1rem",
                          color: "hsl(var(--fg2))",
                        }}
                      >
                        {g.groupName || "—"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer actions */}
          <div style={{ display: "flex", gap: "1rem", marginTop: "auto" }}>
            <button
              type="button"
              disabled={importing}
              className="btn btn-ghost"
              style={{ flex: 1 }}
              onClick={onCancel}
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={importing || importPreview.errors.length > 0}
              className="btn btn-primary"
              style={{
                flex: 1,
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                opacity:
                  importing || importPreview.errors.length > 0 ? 0.5 : 1,
                cursor:
                  importing || importPreview.errors.length > 0
                    ? "not-allowed"
                    : "pointer",
              }}
              onClick={onConfirm}
            >
              {importing ? (
                <>
                  <Loader2 className="spin" size={16} />
                  <span>A importar...</span>
                </>
              ) : (
                <>
                  <Upload size={16} />
                  <span>Confirmar e Importar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
