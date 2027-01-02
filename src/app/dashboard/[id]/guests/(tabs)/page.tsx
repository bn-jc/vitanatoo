"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import {
  Users, ExternalLink,
  Layout as LayoutIcon, MessageSquare, Clock, Loader2
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationHeader from "@/components/dashboard/InvitationNav";
import PublishToggleButton from "@/components/dashboard/PublishToggleButton";
import { readyToPublish } from "@/lib/event-place";
import { useGuestContext, type ActiveSection } from "./GuestContext";
import GuestsSection from "@/components/dashboard/guests/GuestsSection";
import { itemKeys } from "@/lib/tab-keys";

const Waiting = () => <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}><Loader2 className="spin" size={28} style={{ color: "hsl(var(--p))" }} /></div>;
// Each fetched when it's opened: the list doesn't wait for what the others need.
const TablesSection = dynamic(() => import("@/components/dashboard/guests/TablesSection"), { ssr: false, loading: Waiting });
const LogsSection = dynamic(() => import("@/components/dashboard/guests/LogsSection"), { ssr: false, loading: Waiting });
const MessagesSection = dynamic(() => import("@/components/dashboard/guests/messages/MessagesSection"), { ssr: false, loading: Waiting });


export default function GuestListPage() {
  const { id } = useParams<{ id: string }>();
  const {
    inv,
    guests,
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
            className="btn btn-ghost btn-sm btn-icon"
            title="Ver convite" aria-label="Ver convite"
            onClick={() => window.open(invitePreviewPath(inv), "_blank")}>
            <ExternalLink size={14} />
          </button>
          <PublishToggleButton published={inv.status === "PUBLISHED"} ready={readyToPublish(inv, guests)} onToggle={togglePublish} />
        </>}
      />

      <main className="dash-main" style={{ maxWidth: 1000 }}>
        <div className="segmented-control" role="tablist" aria-label={area === "guests" ? "Convidados" : "Mensagens"} onKeyDown={itemKeys}>
          {subTabs.map(item => {
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`tab-${item.key}`}
                aria-selected={isActive}
                aria-controls="guests-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveSection(item.key)}
                className={`segmented-item${isActive ? " active" : ""}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="anim-up" role="tabpanel" id="guests-panel" aria-labelledby={`tab-${activeSection}`}>
          {activeSection === "guests" && <GuestsSection />}
          {activeSection === "tables" && <TablesSection />}
          {activeSection === "broadcast" && <MessagesSection />}
          {activeSection === "logs" && <LogsSection />}
        </div>
      </main>
    </div>
  );
}
