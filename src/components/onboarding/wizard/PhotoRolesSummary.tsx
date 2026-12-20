"use client";
import { Image as Img } from "lucide-react";
import { ROLE_SUMMARY_LABEL, rolePhotoUrl, type PhotoItem, type PhotoRole } from "./wizard-photos";

/** Which special photos (cover, bride, groom, the couple) have been picked. */
export default function PhotoRolesSummary({ photos }: { photos: PhotoItem[] }) {
  return (
    <div className="glass" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <h4 style={{ fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase", color: "hsl(var(--fg2))" }}>Identificação Necessária</h4>
      {(["splash", "bride", "groom", "gallery"] as PhotoRole[]).map(r => {
        const url = rolePhotoUrl(photos, r);
        return (
          <div key={r} style={{ display: "flex", alignItems: "center", gap: "1rem", opacity: url ? 1 : 0.4 }}>
            <div style={{ width: 50, height: 50, borderRadius: "0.75rem", overflow: "hidden", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
              {url ? (
                r === "video" ? <video src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src={url} alt={`Pré-visualização: ${r}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Img size={16} /></div>}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{ROLE_SUMMARY_LABEL[r]}</div>
              <div style={{ fontSize: "0.7rem", color: url ? "hsl(var(--ok))" : "hsl(var(--fg2))", fontWeight: 700 }}>{url ? "✓ Identificada" : "Pendente"}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
