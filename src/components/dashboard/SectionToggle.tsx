import React from 'react';
import Toggle from "../ui/Toggle";

interface SectionToggleProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  children?: React.ReactNode;
}

export default function SectionToggle({ icon, title, desc, enabled, onToggle, children }: SectionToggleProps) {
  return (
    <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "1.5rem 2rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}>{icon}</div>
          <div>
            <h4 style={{ fontWeight: 700 }}>{title}</h4>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>{desc}</p>
          </div>
        </div>
        <Toggle enabled={enabled} onToggle={onToggle} />
      </div>
      {enabled && children && (
        <div style={{ borderTop: "1px solid hsl(var(--border))", marginTop: "1.25rem", paddingTop: "1.25rem" }}>
          {children}
        </div>
      )}
    </div>
  );
}
