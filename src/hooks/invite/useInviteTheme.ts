"use client";
import { useState, useSyncExternalStore } from "react";
import type { Template } from "@/lib/templates";

// The device's light/dark setting (Android, iOS and desktop browsers all
// expose it via prefers-color-scheme), read as an external store so it's
// available from the first client render without an effect. The server has
// no device to ask, so its snapshot is null ("unknown").
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
const hasMatchMedia = () => typeof window !== "undefined" && typeof window.matchMedia === "function";
function subscribeToColorScheme(onChange: () => void) {
  if (!hasMatchMedia()) return () => {};
  const mql = window.matchMedia(DARK_SCHEME_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}
const getDevicePrefersDark = () => (hasMatchMedia() ? window.matchMedia(DARK_SCHEME_QUERY).matches : null);
const getServerPrefersDark = () => null;

export type InviteTheme = "light" | "dark";

/**
 * The invitation's light/dark theme. The guest's own choice (the button in
 * InviteNavigation) wins; then a template that opens in its own theme
 * whatever the device says (Noite de Festa opens at night); then the
 * device's setting; before that's known (on the server) the template's
 * default category.
 */
export function useInviteTheme(tmpl: Template): [InviteTheme, (theme: InviteTheme) => void] {
  const [chosenTheme, setTheme] = useState<InviteTheme | null>(null);
  const devicePrefersDark = useSyncExternalStore(subscribeToColorScheme, getDevicePrefersDark, getServerPrefersDark);
  const theme: InviteTheme =
    chosenTheme ?? tmpl.defaultTheme ?? (devicePrefersDark === null ? (tmpl.category === 'Dark' ? 'dark' : 'light') : devicePrefersDark ? 'dark' : 'light');
  return [theme, setTheme];
}
