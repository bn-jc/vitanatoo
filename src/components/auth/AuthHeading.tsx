import type { ReactNode } from "react";
import { Heart } from "lucide-react";

/** The logo, title and one-line explanation at the top of the login card. */
export default function AuthHeading({ title, titleSize, subtitle }: { title: string; titleSize: string; subtitle: ReactNode }) {
  return (
    <div style={{ textAlign: "center", marginBottom: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.25rem" }}>
        <div className="brand-icon" style={{ width: "3.5rem", height: "3.5rem", borderRadius: "1.1rem" }}>
          <Heart fill="white" color="white" size={24} />
        </div>
      </div>
      <h1 style={{ fontFamily: "var(--serif)", fontSize: titleSize, fontWeight: 700, marginBottom: "0.5rem" }}>
        {title}
      </h1>
      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
        {subtitle}
      </p>
    </div>
  );
}
