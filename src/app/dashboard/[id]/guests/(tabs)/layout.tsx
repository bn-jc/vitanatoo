"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Loader2, Send, EyeOff } from "lucide-react";
import {
  getInvitation, saveInvitationResult, getGuests, getTables, getGuestGroups, getSentMessages,
  type Invitation, type Guest, type Table, type GuestGroup, type SentMessage
} from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/users";
import { useInstance } from "@/lib/InstanceContext";
import { publishDescription } from "@/lib/publish-confirm";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { GuestContext, type ActiveSection } from "./GuestContext";

export default function GuestsTabsLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { id } = useParams<{ id: string }>();
  const { success, error } = useToast();
  const { mode } = useInstance();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [groups, setGroups] = useState<GuestGroup[]>([]);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Which section is showing comes from the address (?section=…), so the
  // shared navigation's links, back/forward and deep links all switch it.
  const sectionParam = searchParams.get("section");
  const activeSection: ActiveSection =
    sectionParam === "tables" || sectionParam === "broadcast" || sectionParam === "logs" ? sectionParam : "guests";


  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [groupFilter, setGroupFilter] = useState<string>("ALL");

  const loadLogs = useCallback(async () => {
    if (!id) return;
    setLoadingLogs(true);
    try {
      const messages = await getSentMessages(id as string);
      setSentMessages(messages);
    } catch (e) {
      console.error("Error fetching logs", e);
    } finally {
      setLoadingLogs(false);
    }
  }, [id]);

  // Pushed, not replaced: each section is a step in the history, so "back"
  // (the phone's swipe included) returns to the section before, not to
  // whatever page came before the guest area.
  const setActiveSection = useCallback((section: ActiveSection) => {
    if (section === activeSection) return;
    router.push(section === "guests" ? `/dashboard/${id}/guests` : `/dashboard/${id}/guests?section=${section}`, { scroll: false });
  }, [router, id, activeSection]);

  // Pushed, not replaced, so "back" returns to where it was opened from.
  const editGuest = useCallback((guestId: string) => {
    router.push(`/dashboard/${id}/guests?edit=${encodeURIComponent(guestId)}`, { scroll: false });
  }, [router, id]);

  // Opening the history (by any route: tab, link, back button) refreshes it.
  useEffect(() => {
    // Fetching on arrival is what this effect is for (the section changes
    // through the URL, not through a handler here).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (activeSection === "logs") loadLogs();
  }, [activeSection, loadLogs]);

  const refreshData = async () => {
    if (!id) return;
    try {
      const [guestsData, tablesData, groupsData] = await Promise.all([
        getGuests(id as string), getTables(id as string), getGuestGroups(id as string),
      ]);
      setGuests(guestsData);
      setTables(tablesData);
      setGroups(groupsData);
    } catch (e) {
      console.error("Error refreshing data", e);
    }
  };

  // Load Data
  useEffect(() => {
    async function load() {
      if (!id) return;
      // In parallel, not one after another (see the overview page).
      const [user, data, guestsData, tablesData, groupsData] = await Promise.all([
        getCurrentUser(), getInvitation(id as string),
        getGuests(id as string), getTables(id as string), getGuestGroups(id as string),
      ]);
      if (!user) { router.push("/login"); return; }
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      setInv(data);
      setGuests(guestsData);
      setTables(tablesData);
      setGroups(groupsData);
      setLoading(false);
    }
    load();
  }, [id, router]);

  const togglePublish = async () => {
    if (!inv) return;
    const isPublished = inv.status === "PUBLISHED";

    setConfirmModal({
      show: true,
      tone: "primary",
      icon: isPublished ? EyeOff : Send,
      title: isPublished ? "Voltar a rascunho?" : "Publicar o convite?",
      ...(isPublished
        ? { description: "Os convidados deixam de conseguir abrir o convite até o voltar a publicar. Os links que já enviou continuam iguais." }
        : publishDescription(inv, mode)),
      confirmText: isPublished ? "Voltar a rascunho" : "Publicar",
      onConfirm: async () => {
        const saved = await saveInvitationResult({ ...inv, status: isPublished ? "DRAFT" : "PUBLISHED" });
        if ("error" in saved) {
          // The server's reason when publishing is refused (the plan's limits, src/lib/plan-limits.ts).
          error(isPublished ? "Não foi possível passar o convite a rascunho. Tente novamente." : saved.error);
          return;
        }
        setInv(saved.invitation);
        success(isPublished ? "O convite voltou a rascunho." : "Convite publicado! Já pode enviar os links aos convidados.");
      }
    });
  };

  if (loading || !inv) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "hsl(var(--bg))" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <GuestContext.Provider value={{
      inv, setInv, guests, setGuests, tables, setTables, groups, setGroups, sentMessages, setSentMessages,
      loading, setLoading, loadingLogs, setLoadingLogs,
      confirmModal, setConfirmModal, statusFilter, setStatusFilter, groupFilter, setGroupFilter,
      activeSection, setActiveSection, editGuest,
      loadLogs, refreshData, togglePublish
    }}>
      {children}

      {/* Portalled so it stays above the guest drawer (also portalled). */}
      <Portal>
        <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />
      </Portal>
    </GuestContext.Provider>
  );
}
