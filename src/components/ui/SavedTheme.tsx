"use client";
import { useSavedTheme } from "./ThemeToggle";

/** Applies the dashboard's chosen light or dark on a page without its button. */
export default function SavedTheme() {
  useSavedTheme();
  return null;
}
