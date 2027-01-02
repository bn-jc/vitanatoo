import type { Metadata } from "next";
import SettingsShell from "./SettingsShell";

export const metadata: Metadata = { title: "Editar o convite" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsShell>{children}</SettingsShell>;
}
