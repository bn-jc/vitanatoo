"use client";
import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import { Settings, Palette, LayoutList, Sliders } from "lucide-react";

export interface SettingsTabRoute {
  name: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

export default function SettingsTabs() {
  const pathname = usePathname();
  const { id } = useParams<{ id: string }>();

  // Four places, each with one job: the essentials, what guests see first and
  // the look, every part of the invitation (with its own texts), and the rest.
  const tabRoutes: SettingsTabRoute[] = [
    { name: "Geral", label: "Geral", icon: <Settings size={16} />, path: `/dashboard/${id}/settings` },
    { name: "Aspeto", label: "Capa & Aspeto", icon: <Palette size={16} />, path: `/dashboard/${id}/settings/media` },
    { name: "Secções", label: "Secções", icon: <LayoutList size={16} />, path: `/dashboard/${id}/settings/sections` },
    { name: "Avançado", label: "Avançado", icon: <Sliders size={16} />, path: `/dashboard/${id}/settings/advanced` },
  ];

  return (
    <div className="segmented-control settings-tabs">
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
