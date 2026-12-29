"use client";
import React, { useEffect, useSyncExternalStore } from "react";
import { Sun, Moon } from "lucide-react";

type Theme = "dark" | "light";
const STORAGE_KEY = "theme";
const THEME_CHANGE_EVENT = "vitana:theme-change";

// The dashboard theme, read as an external store. A toggle on this page sets
// pageTheme (so it applies even where localStorage can't be written, e.g.
// private mode) and announces it with THEME_CHANGE_EVENT, keeping every
// ThemeToggle in sync; a change saved in another tab arrives as a "storage"
// event and takes over again.
let pageTheme: Theme | null = null;

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    pageTheme = null;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}
function getSavedTheme(): Theme {
  if (pageTheme) return pageTheme;
  try {
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}
// Unknown on the server (no localStorage) — renders the placeholder.
const getServerTheme = (): Theme | null => null;

/** The saved theme (null on the server), applied to the page. */
export function useSavedTheme(): Theme | null {
  const theme = useSyncExternalStore(subscribe, getSavedTheme, getServerTheme);
  useEffect(() => {
    if (theme) document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  return theme;
}

export default function ThemeToggle() {
  const theme = useSavedTheme();
  const mounted = theme !== null;

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    pageTheme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable (e.g. private mode): the change still applies to this page.
    }
    document.documentElement.setAttribute("data-theme", next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  if (!mounted) {
    return (
      <div className="theme-toggle-btn" style={{ opacity: 0.5 }}>
        <Sun size={20} />
      </div>
    );
  }

  return (
    <button 
      onClick={toggle} 
      className="theme-toggle-btn" 
      title={theme === "dark" ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
      aria-label={theme === "dark" ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
    >
      {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
