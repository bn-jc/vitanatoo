"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React from "react";
import { useParams } from "next/navigation";
import {
  Users, ExternalLink,
  Layout as LayoutIcon, MessageSquare, Clock
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationHeader from "@/components/dashboard/InvitationNav";
import { useGuestContext, type ActiveSection } from "./GuestContext";
import GuestsSection from "@/components/dashboard/guests/GuestsSection";
import TablesSection from "@/components/dashboard/guests/TablesSection";
import LogsSection from "@/components/dashboard/guests/LogsSection";
import MessagesSection from "@/components/dashboard/guests/messages/MessagesSection";


export default function GuestListPage() {
  const { id } = useParams<{ id: string }>();
  const {
    inv,
    togglePublish,
    activeSection,
    setActiveSection,
  } = useGuestContext();

  if (!inv) return null;

  // Two places share this page: Convidados (the list and tables) and
  // Mensagens (sending and the history), each with its own two tabs.
  const area = activeSection === "broadcast" || activeSection === "logs" ? "messages" : "guests";
  const subTabs: { key: ActiveSection; label: string; icon: React.ReactNode }[] = area === "guests"
    ? [
        { key: "guests", label: "Lista", icon: <Users size={18} /> },
        { key: "tables", label: "Mesas", icon: <LayoutIcon size={18} /> },
      ]
    : [
        { key: "broadcast", label: "Enviar", icon: <MessageSquare size={18} /> },
        { key: "logs", label: "Histórico", icon: <Clock size={18} /> },
      ];

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", paddingBottom: "5rem" }}>
      <div className="mesh-bg" />

      <InvitationHeader
        id={id as string}
        inv={inv}
        active={area}
        actions={<>
          <ThemeToggle />
          <button
            type="button"
            className="btn btn-ghost" style={{ padding: "0.4rem 0.75rem", fontSize: "0.8rem" }}
            title="Ver convite" aria-label="Ver convite"
            onClick={() => window.open(invitePreviewPath(inv), "_blank")}>
            <ExternalLink size={14} />
          </button>
          <button
            type="button"
            className="btn btn-primary" style={{ padding: "0.4rem 0.85rem", fontSize: "0.8rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(var(--ok-fill))" : undefined }}
            onClick={togglePublish}>
            {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
          </button>
        </>}
      />

      <main className="dash-main" style={{ maxWidth: 1000 }}>
        <div className="segmented-control" role="tablist" aria-label={area === "guests" ? "Convidados" : "Mensagens"}>
          {subTabs.map(item => {
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveSection(item.key)}
                className={`segmented-item${isActive ? " active" : ""}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="anim-up">
          {activeSection === "guests" && <GuestsSection />}
          {activeSection === "tables" && <TablesSection />}
          {activeSection === "broadcast" && <MessagesSection />}
          {activeSection === "logs" && <LogsSection />}
        </div>
      </main>
    </div>
  );
}
