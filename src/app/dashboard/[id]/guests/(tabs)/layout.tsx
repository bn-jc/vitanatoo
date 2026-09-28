"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Users, Loader2 } from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests, getTables, getGuestGroups, getSentMessages,
  type Invitation, type Guest, type Table, type GuestGroup, type SentMessage
} from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/users";
import Portal from "@/components/ui/Portal";
import { useInvitationTemplates } from "@/hooks/guests/useInvitationTemplates";
import { GuestContext, type ActiveSection } from "./GuestContext";

export default function GuestsTabsLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { id } = useParams<{ id: string }>();
  const { success } = useToast();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [groups, setGroups] = useState<GuestGroup[]>([]);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Active section — driven by query param or state
  const [initialSection] = useState<ActiveSection>(() => (searchParams.get("section") as ActiveSection) || "guests");
  const [activeSection, setActiveSectionState] = useState<ActiveSection>(initialSection);

  const { templates, saving: savingTemplates, saveTemplates } = useInvitationTemplates(inv, setInv);

  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [groupFilter, setGroupFilter] = useState<string>("ALL");
  const [filterLoading, setFilterLoading] = useState(false);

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

  // Switching to the logs tab refreshes them — done here, where the switch
  // happens, rather than in an effect watching activeSection.
  const setActiveSection = useCallback((section: ActiveSection) => {
    setActiveSectionState(section);
    if (section === "logs") loadLogs();
  }, [loadLogs]);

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
      const user = await getCurrentUser();
      if (!user) { router.push("/login"); return; }
      if (!id) return;

      const data = await getInvitation(id as string);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      setInv(data);
      // Opened straight on the logs tab (?section=logs): fetch them now.
      if (initialSection === "logs") loadLogs();
      const [guestsData, tablesData, groupsData] = await Promise.all([
        getGuests(id as string), getTables(id as string), getGuestGroups(id as string),
      ]);
      setGuests(guestsData);
      setTables(tablesData);
      setGroups(groupsData);
      setLoading(false);
    }
    load();
  }, [id, router, initialSection, loadLogs]);

  const togglePublish = async () => {
    if (!inv) return;
    const isPublished = inv.status === "PUBLISHED";

    setConfirmModal({
      show: true,
      title: isPublished ? "Alterar Status do Convite?" : "Publicar Convite?",
      description: isPublished
        ? "Tem a certeza que deseja alterar o status do convite para Rascunho (ocultar do público)?"
        : "Tem a certeza que deseja publicar o convite e torná-lo visível para todos os convidados?",
      onConfirm: async () => {
        const updated: Invitation = { ...inv, status: isPublished ? "DRAFT" : "PUBLISHED" };
        await saveInvitation(updated);
        setInv(updated);
        success(isPublished ? "Status alterado para rascunho!" : "Convite publicado com sucesso!");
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
      waTemplate: templates.waTemplate, nudgeTemplate: templates.nudgeTemplate, infoTemplate: templates.infoTemplate,
      savingTemplates, saveTemplates,
      confirmModal, setConfirmModal, statusFilter, setStatusFilter, groupFilter, setGroupFilter, filterLoading, setFilterLoading,
      activeSection, setActiveSection,
      loadLogs, refreshData, togglePublish
    }}>
      {children}

      {/* Global Confirmation Modal */}
      {confirmModal && confirmModal.show && (
        <Portal>
          <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
            <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
              <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(var(--p) / 0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
                <Users size={24} style={{ color: "hsl(var(--p))" }} />
              </div>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
                {confirmModal.title}
              </h3>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
                {confirmModal.description}
              </p>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmModal(null)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(var(--p))", color: "white", transition: "opacity 0.2s" }}
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(null);
                  }}>
                  {confirmModal.confirmText || "Confirmar"}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </GuestContext.Provider>
  );
}
