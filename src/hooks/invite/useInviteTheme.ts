"use client";
import { useState, useSyncExternalStore } from "react";
import type { Template } from "@/lib/templates";
import type { OpenTheme } from "@/lib/invite-options";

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
 * InviteNavigation) wins; then the invitation's own setting (openTheme:
 * new Mpingo Real ones open dark); then a template that opens in its own theme
 * whatever the device says (Noite de Festa opens at night), unless it has a
 * dark palette of its own (Lilás e Ouro Rosa's darkColors) and the device
 * is dark; then the device's setting; before that's
 * known (on the server) the template's default.
 */
export function useInviteTheme(tmpl: Template, openTheme?: OpenTheme | null): [InviteTheme, (theme: InviteTheme) => void] {
  const [chosenTheme, setTheme] = useState<InviteTheme | null>(null);
  const devicePrefersDark = useSyncExternalStore(subscribeToColorScheme, getDevicePrefersDark, getServerPrefersDark);
  // A light template with its own dark palette opens dark on a dark-mode phone.
  const followsDevice = devicePrefersDark !== null && (openTheme === "device" || !tmpl.defaultTheme || (devicePrefersDark && !!tmpl.darkColors));
  const theme: InviteTheme =
    chosenTheme ?? (openTheme === "dark" || openTheme === "light" ? openTheme : followsDevice ? (devicePrefersDark ? 'dark' : 'light') : tmpl.defaultTheme ?? (tmpl.category === 'Dark' ? 'dark' : 'light'));
  return [theme, setTheme];
}
