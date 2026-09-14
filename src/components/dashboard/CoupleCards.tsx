"use client";
import { type Invitation } from "@/lib/invitations";

interface CoupleCardsProps {
  inv: Invitation;
}

export default function CoupleCards({ inv }: CoupleCardsProps) {
  return (
    <div className="couple-grid" style={{ display: "grid", gap: "1rem", marginBottom: "2.5rem" }}>
      {(["bride", "groom"] as const).map(who => (
        <div key={who} className="couple-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <img src={(who === "bride" ? inv.brideImage : inv.groomImage) || undefined} alt=""
            style={{ width: 64, height: 64, borderRadius: "1rem", objectFit: "cover", flexShrink: 0 }} />
          <div>
            <div className="label" style={{ marginBottom: "0.25rem" }}>{who === "bride" ? "A Noiva" : "O Noivo"}</div>
            <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{who === "bride" ? inv.brideName : inv.groomName}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
