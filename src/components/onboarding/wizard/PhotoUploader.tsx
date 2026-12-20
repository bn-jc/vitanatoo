"use client";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import { ASSIGNABLE_ROLES, ROLE_BUTTON_LABEL, type PhotoItem, type PhotoRole } from "./wizard-photos";
import type { WizardUploadState } from "@/hooks/onboarding/useWizardUploads";

interface PhotoUploaderProps {
  photos: PhotoItem[];
  upload: WizardUploadState;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: (index: number) => void;
  onAssignRole: (index: number, role: PhotoRole) => void;
}

/** The drop zone (before any photo) or the grid of photos, each with its role buttons, and a tile to add more. */
export default function PhotoUploader({ photos, upload, onUpload, onRemove, onAssignRole }: PhotoUploaderProps) {
  const { uploading, progress: uploadProgress, fileIndex: uploadFileIndex, totalFiles: uploadTotalFiles } = upload;
  return photos.length < 1 ? (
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
      <input type="file" multiple accept="image/*" onChange={onUpload} disabled={uploading === "batch"} style={{ position: "absolute", inset: 0, opacity: 0, cursor: uploading === "batch" ? "not-allowed" : "pointer" }} />
    </div>
  ) : (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "1rem" }}>
      {photos.map((p, i) => (
       <div key={i} style={{ position: "relative", aspectRatio: "4/5", borderRadius: "1rem", overflow: "hidden", border: "1px solid hsl(var(--border))", background: "black" }}>
          {p.type === "video" ? (
            <video src={p.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} muted />
          ) : (
            <img src={p.url} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
          )}
          <button onClick={() => onRemove(i)} style={{ position: "absolute", top: "0.5rem", right: "0.5rem", background: "rgba(0,0,0,0.5)", color: "white", border: "none", borderRadius: "50%", width: "2rem", height: "2rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}><Trash2 size={12} /></button>
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "0.5rem", background: "linear-gradient(transparent, rgba(0,0,0,0.8))", display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
            {ASSIGNABLE_ROLES.map(r => (
              <button key={r} onClick={() => onAssignRole(i, r)} style={{ flex: 1, padding: "0.35rem 0.15rem", fontSize: "0.5rem", fontWeight: 800, borderRadius: "4px", border: "none", cursor: "pointer", background: p.role === r ? "hsl(var(--p-fill))" : "rgba(255,255,255,0.2)", color: "white", textTransform: "uppercase", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
                {ROLE_BUTTON_LABEL[r]}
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
                <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "hsl(var(--fg2))" }}>{uploadProgress}%</div>
              </>
            )}
          </div>
        ) : <Plus size={20} />}
        <input type="file" multiple accept="image/*" onChange={onUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
      </div>
    </div>
  );
}
