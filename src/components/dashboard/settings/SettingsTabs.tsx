"use client";
import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import { Settings, Palette, Sparkles, Type, Gift, Sliders } from "lucide-react";

export interface SettingsTabRoute {
  name: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

export default function SettingsTabs() {
  const pathname = usePathname();
  const { id } = useParams<{ id: string }>();

  const tabRoutes: SettingsTabRoute[] = [
    { name: "Detalhes", label: "Geral", icon: <Settings size={16} />, path: `/dashboard/${id}/settings` },
    { name: "Design", label: "Design", icon: <Palette size={16} />, path: `/dashboard/${id}/settings/media` },
    { name: "Funcionalidades", label: "Funcionalidades", icon: <Sparkles size={16} />, path: `/dashboard/${id}/settings/sections` },
    { name: "Textos", label: "Textos", icon: <Type size={16} />, path: `/dashboard/${id}/settings/texts` },
    { name: "Presentes", label: "Presentes", icon: <Gift size={16} />, path: `/dashboard/${id}/settings/registry` },
    { name: "Avançado", label: "Avançado", icon: <Sliders size={16} />, path: `/dashboard/${id}/settings/advanced` },
  ];

  return (
    <div className="segmented-control">
      {tabRoutes.map(tab => (
        <Link
          key={tab.name}
          href={tab.path}
          className={`segmented-item ${pathname === tab.path ? "active" : ""}`}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </Link>
      ))}
    </div>
  );
}
