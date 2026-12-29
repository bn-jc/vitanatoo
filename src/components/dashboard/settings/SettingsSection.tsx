"use client";
import React, { useEffect, useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import Toggle from "@/components/ui/Toggle";

/**
 * Brings the matching part of the invitation into view in the settings
 * preview (desktop panel or phone drawer), when it's on screen there — it
 * isn't while the cover/splash is still closed.
 */
export function scrollPreviewTo(targetId: string) {
  for (const frameId of ["preview-iframe", "mobile-preview-iframe"]) {
    const frame = document.getElementById(frameId) as HTMLIFrameElement | null;
    try {
      frame?.contentDocument?.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      // Not same-origin or not loaded yet: nothing to scroll.
    }
  }
}

interface SettingsSectionProps {
  /** Anchor (settings/sections#id) that opens this card. */
  id: string;
  icon: React.ReactNode;
  title: string;
  /** One line shown while closed: what's set, or what it's for. */
  summary: React.ReactNode;
  /** With these, the card has an on/off switch for the part of the invitation. */
  enabled?: boolean;
  onToggle?: (enabled: boolean) => void;
  /** Arriving at it by its #id while it's off opens it to fill in, and the
   * first change turns it on. Not for a part that messages guests. */
  fillWhenAsked?: boolean;
  /** Id of this part in the invitation, to scroll the preview to it. */
  previewTarget?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

/**
 * One part of the invitation in Settings: its switch, a one-line summary,
 * and — opened — everything about it (content, heading text, options), so
 * each thing has a single place to change it.
 */
export default function SettingsSection({
  id, icon, title, summary, enabled, onToggle, fillWhenAsked = false, previewTarget, defaultOpen = false, children,
}: SettingsSectionProps) {
  const hasSwitch = onToggle !== undefined;
  const isOn = !hasSwitch || !!enabled;
  const [open, setOpen] = useState(defaultOpen);
  const [asked, setAsked] = useState(false);
  const shown = open && (isOn || (asked && fillWhenAsked));
  // From one recommendation to the next (EssentialsNext) only the address changes.
  const from = useSearchParams()?.toString();

  // Arriving with #id in the address (e.g. from a link elsewhere) opens and
  // shows this card.
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === `#${id}`) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(true);
      setAsked(true);
      const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      return () => clearTimeout(timer);
    }
  }, [id, from]);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next && previewTarget) scrollPreviewTo(previewTarget);
  };

  return (
    <section id={id} className={`settings-section auth-card${shown ? " open" : ""}${isOn ? "" : " off"}`} aria-labelledby={`${id}-title`}>
      <div className="settings-section-head">
        <button type="button" className="settings-section-toggle" aria-expanded={shown} aria-controls={`${id}-body`} onClick={toggleOpen} disabled={!isOn}>
          <span className="settings-section-icon">{icon}</span>
          <span className="settings-section-text">
            <span id={`${id}-title`} className="settings-section-title">{title}</span>
            <span className="settings-section-summary">{isOn ? summary : shown ? "Aparece no convite assim que o preencher." : "Desligado — não aparece no convite."}</span>
          </span>
          {isOn && <ChevronDown size={18} className="settings-section-chevron" aria-hidden="true" />}
        </button>
        {hasSwitch && (
          <Toggle
            enabled={!!enabled}
            label={`Mostrar "${title}" no convite`}
            onToggle={(v) => {
              onToggle!(v);
              // Switching a part on opens it, ready to fill in.
              if (v) { setOpen(true); if (previewTarget) setTimeout(() => scrollPreviewTo(previewTarget), 400); }
            }}
          />
        )}
      </div>
      {shown && (
        <div id={`${id}-body`} className="settings-section-body" onChange={isOn ? undefined : () => onToggle!(true)}>
          {children}
        </div>
      )}
    </section>
  );
}

/** "Título no convite" field shared by every section. */
export function SectionHeadingField({ value, placeholder, onChange, label = "Título no convite" }: { value: string | null | undefined; placeholder: string; onChange: (v: string) => void; label?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} type="text" className="input" placeholder={placeholder} value={value || ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
