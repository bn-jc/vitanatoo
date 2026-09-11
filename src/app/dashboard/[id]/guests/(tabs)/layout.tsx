"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Users, Loader2 } from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests, getTables, getSentMessages,
  type Invitation, type Guest, type Table, type SentMessage
} from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/users";
import Portal from "@/components/ui/Portal";

export type ActiveSection = "guests" | "tables" | "broadcast" | "logs";

interface GuestContextType {
  inv: Invitation | null;
  setInv: React.Dispatch<React.SetStateAction<Invitation | null>>;
  guests: Guest[];
  setGuests: React.Dispatch<React.SetStateAction<Guest[]>>;
  tables: Table[];
  setTables: React.Dispatch<React.SetStateAction<Table[]>>;
  sentMessages: SentMessage[];
  setSentMessages: React.Dispatch<React.SetStateAction<SentMessage[]>>;
  sharedGuestIds: string[];
  setSharedGuestIds: React.Dispatch<React.SetStateAction<string[]>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  loadingLogs: boolean;
  setLoadingLogs: React.Dispatch<React.SetStateAction<boolean>>;

  waTemplate: string;
  setWaTemplate: (t: string) => void;
  nudgeTemplate: string;
  setNudgeTemplate: (t: string) => void;
  infoTemplate: string;
  setInfoTemplate: (t: string) => void;

  confirmModal: {
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null;
  setConfirmModal: React.Dispatch<React.SetStateAction<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>>;

  statusFilter: string;
  setStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  filterLoading: boolean;
  setFilterLoading: React.Dispatch<React.SetStateAction<boolean>>;

  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;

  markAsShared: (gId: string) => void;
  unmarkAsShared: (gId: string) => void;
  loadLogs: () => Promise<void>;
  refreshData: () => Promise<void>;
  togglePublish: () => Promise<void>;
}

const GuestContext = createContext<GuestContextType | null>(null);

export function useGuestContext() {
  const context = useContext(GuestContext);
  if (!context) {
    throw new Error("useGuestContext must be used within a GuestProvider");
  }
  return context;
}

export default function GuestsTabsLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { id } = useParams<{ id: string }>();
  const { success } = useToast();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [sharedGuestIds, setSharedGuestIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Active section — driven by query param or state
  const initialSection = (searchParams.get("section") as ActiveSection) || "guests";
  const [activeSection, setActiveSection] = useState<ActiveSection>(initialSection);

  // Template states
  const [waTemplate, setWaTemplateState] = useState("Olá *{{nome}}*! Temos o prazer de vos convidar para o nosso casamento. Por favor confirmem a vossa presença através do link personalizado: {{link}}");
  const [nudgeTemplate, setNudgeTemplateState] = useState("Olá *{{nome}}*! Só para lembrar que o prazo para confirmar a presença no nosso casamento está a terminar. Confirma o RSVP no link: {{link}}");
  const [infoTemplate, setInfoTemplateState] = useState("Olá *{{nome}}*! Obrigado por confirmares a tua presença no nosso casamento. Acede ao link para ver o mapa de mesas e outras novidades: {{link}}");

  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [filterLoading, setFilterLoading] = useState(false);

  // Read templates from localstorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`vitanatoo_wa_template_${id}`) || localStorage.getItem("vitanatoo_wa_template");
      if (saved) setWaTemplateState(saved);

      const savedNudge = localStorage.getItem(`vitanatoo_wa_nudge_template_${id}`) || localStorage.getItem("vitanatoo_wa_nudge_template");
      if (savedNudge) setNudgeTemplateState(savedNudge);

      const savedInfo = localStorage.getItem(`vitanatoo_wa_info_template_${id}`) || localStorage.getItem("vitanatoo_wa_info_template");
      if (savedInfo) setInfoTemplateState(savedInfo);

      const savedShared = localStorage.getItem(`vitanatoo_shared_guests_${id}`);
      if (savedShared) {
        try {
          setSharedGuestIds(JSON.parse(savedShared));
        } catch (e) {
          console.error("Error parsing shared guest list", e);
        }
      }
    }
  }, [id]);

  const setWaTemplate = (text: string) => {
    setWaTemplateState(text);
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_wa_template_${id}`, text);
    }
  };

  const setNudgeTemplate = (text: string) => {
    setNudgeTemplateState(text);
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_wa_nudge_template_${id}`, text);
    }
  };

  const setInfoTemplate = (text: string) => {
    setInfoTemplateState(text);
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_wa_info_template_${id}`, text);
    }
  };

  const markAsShared = (gId: string) => {
    setSharedGuestIds(prev => {
      const next = prev.includes(gId) ? prev : [...prev, gId];
      if (typeof window !== "undefined") {
        localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(next));
      }
      return next;
    });
  };

  const unmarkAsShared = (gId: string) => {
    setSharedGuestIds(prev => {
      const next = prev.filter(sid => sid !== gId);
      if (typeof window !== "undefined") {
        localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(next));
      }
      return next;
    });
  };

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

  const refreshData = async () => {
    if (!id) return;
    try {
      const guestsData = await getGuests(id as string);
      const tablesData = await getTables(id as string);
      setGuests(guestsData);
      setTables(tablesData);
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
      const guestsData = await getGuests(id as string);
      const tablesData = await getTables(id as string);
      setGuests(guestsData);
      setTables(tablesData);
      setLoading(false);
    }
    load();
  }, [id, router]);

  // Sync logs when switching to logs section
  useEffect(() => {
    if (activeSection === "logs") {
      loadLogs();
    }
  }, [activeSection, loadLogs]);

  const togglePublish = async () => {
    if (!inv) return;
    const isPublished = inv.status === "PUBLISHED";

    if (!isPublished && !inv.isPaid) {
      setConfirmModal({
        show: true,
        title: "Ativação Necessária 💳",
        description: "Para publicar o seu convite de casamento e torná-lo acessível a todos os seus convidados, é necessário efetuar a ativação (pagamento) do convite.",
        confirmText: "Ativar Convite",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }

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
      inv, setInv, guests, setGuests, tables, setTables, sentMessages, setSentMessages,
      sharedGuestIds, setSharedGuestIds, loading, setLoading, loadingLogs, setLoadingLogs,
      waTemplate, setWaTemplate, nudgeTemplate, setNudgeTemplate, infoTemplate, setInfoTemplate,
      confirmModal, setConfirmModal, statusFilter, setStatusFilter, filterLoading, setFilterLoading,
      activeSection, setActiveSection,
      markAsShared, unmarkAsShared, loadLogs, refreshData, togglePublish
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
