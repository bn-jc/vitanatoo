"use client";
import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { useRouter, useParams, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, Users, Layout as LayoutIcon, Phone, Clock, Loader2, ExternalLink, Trash2
} from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests, getTables, getSentMessages,
  type Invitation, type Guest, type Table, type SentMessage
} from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Portal from "@/components/ui/Portal";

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

  markAsShared: (gId: string) => void;
  unmarkAsShared: (gId: string) => void;
  loadLogs: () => Promise<void>;
  refreshData: () => Promise<void>;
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
  const pathname = usePathname();
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { success, error } = useToast();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [sharedGuestIds, setSharedGuestIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);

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
      const next = prev.filter(id => id !== gId);
      if (typeof window !== "undefined") {
        localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(next));
      }
      return next;
    });
  };

  const loadLogs = async () => {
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
  };

  const refreshData = async () => {
    if (!id) return;
    const guestsData = await getGuests(id as string);
    const tablesData = await getTables(id as string);
    setGuests(guestsData);
    setTables(tablesData);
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

  // Sync logs if tab changes
  const activeTab = (() => {
    if (pathname.endsWith("/tables")) return "tables";
    if (pathname.endsWith("/broadcast")) return "broadcast";
    if (pathname.endsWith("/logs")) return "logs";
    return "guests";
  })();

  useEffect(() => {
    if (activeTab === "logs") {
      loadLogs();
    }
  }, [activeTab, id]);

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

  const handleFilterChange = (newFilter: string) => {
    setFilterLoading(true);
    setStatusFilter(newFilter);
    setTimeout(() => {
      setFilterLoading(false);
    }, 300);
  };

  if (loading || !inv) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "hsl(var(--bg))" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  const tabRoutes = [
    { name: "guests", label: "Lista de Convidados", icon: <Users size={16} />, path: `/dashboard/${id}/guests` },
    { name: "tables", label: "Mapa de Mesas", icon: <LayoutIcon size={16} />, path: `/dashboard/${id}/guests/tables` },
    { name: "broadcast", label: "Envio de Mensagens", icon: <Phone size={16} />, path: `/dashboard/${id}/guests/broadcast` },
    { name: "logs", label: "Histórico de Envio", icon: <Clock size={16} />, path: `/dashboard/${id}/guests/logs` }
  ];

  return (
    <GuestContext.Provider value={{
      inv, setInv, guests, setGuests, tables, setTables, sentMessages, setSentMessages,
      sharedGuestIds, setSharedGuestIds, loading, setLoading, loadingLogs, setLoadingLogs,
      waTemplate, setWaTemplate, nudgeTemplate, setNudgeTemplate, infoTemplate, setInfoTemplate,
      confirmModal, setConfirmModal, statusFilter, setStatusFilter, filterLoading, setFilterLoading,
      markAsShared, unmarkAsShared, loadLogs, refreshData
    }}>
      <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
        <div className="mesh-bg" />

        {/* Header */}
        <header className="dash-header">
          <div className="dash-header-inner">
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
                <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
              </Link>
              <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
              <Link href="/dashboard" className="brand hide-mobile" style={{ textDecoration: "none" }}>
                <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
                <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
              </Link>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
              <ThemeToggle />
              <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
              <button
                type="button"
                className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
                onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
                <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
              </button>
              <button
                type="button"
                className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
                onClick={togglePublish}>
                {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
              </button>
            </div>
          </div>
        </header>

        <main className="dash-main" style={{ maxWidth: 1000 }}>
          {/* RSVP Report Summary Cards */}
          <div className="guests-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
            {[
              { label: "Total Convidados", value: guests.reduce((a, g) => a + g.count, 0), color: "hsl(var(--fg))", filter: "ALL" },
              { label: "Confirmados", value: guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0), color: "hsl(145 60% 50%)", filter: "CONFIRMED" },
              { label: "Pendentes", value: guests.filter(g => g.status === "PENDING").reduce((a, g) => a + g.count, 0), color: "hsl(45 90% 55%)", filter: "PENDING" },
              { label: "Recusados", value: guests.filter(g => g.status === "DECLINED").reduce((a, g) => a + g.count, 0), color: "hsl(0 80% 60%)", filter: "DECLINED" },
            ].map((s, idx) => {
              const isActive = statusFilter === s.filter;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    handleFilterChange(s.filter);
                    if (pathname !== `/dashboard/${id}/guests`) {
                      router.push(`/dashboard/${id}/guests?filter=${s.filter}`);
                    }
                  }}
                  style={{
                    cursor: "pointer",
                    border: isActive ? `1.5px solid ${s.color}` : undefined,
                    boxShadow: isActive ? `0 0 15px ${s.color}/0.12` : undefined
                  }}
                  className="stat-card hover-scale"
                >
                  <div className="stat-label">{s.label}</div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                </div>
              );
            })}
          </div>

          {/* Termómetro da Festa (RSVP Gamificado) */}
          {(() => {
            const totalGuests = guests.reduce((a, g) => a + g.count, 0);
            const confirmedCount = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);
            const rsvpRate = totalGuests > 0 ? Math.round((confirmedCount / totalGuests) * 100) : 0;

            const getFestiveMessage = (rate: number) => {
              if (rate === 0) return "A aguardar as primeiras confirmações! A festa começa aqui. 🥂";
              if (rate < 30) return "Os primeiros convidados confirmaram! A contagem decrescente começou. 🍾";
              if (rate < 50) return "Quase metade dos convidados confirmou! A vossa pista de dança vai ter movimento! 💃";
              if (rate < 70) return "Mais de metade dos convidados confirmou! A vossa pista de dança vai ter movimento! 💃";
              if (rate < 90) return "Mais de 70% confirmados! O vosso grande dia vai ser absolutamente memorável! 🌟";
              return "Garrafa cheia! Rolha ao ar! Todos a bordo para celebrar o vosso amor! 👑🎉";
            };

            return (
              <div style={{
                background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
                backdropFilter: "blur(24px)",
                WebkitBackdropFilter: "blur(24px)",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.5rem",
                padding: "1.5rem 2rem",
                display: "flex",
                alignItems: "center",
                gap: "2rem",
                marginBottom: "2rem",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.03)",
                flexWrap: "wrap"
              }}>
                {/* Garrafa Interativa */}
                <div style={{ position: "relative", width: "70px", height: "150px", flexShrink: 0, margin: "0 auto" }}>
                  <svg viewBox="0 0 100 220" style={{ width: "100%", height: "100%" }}>
                    <path
                      d="M35,220 L65,220 C75,220 85,210 85,190 L85,110 C85,90 75,70 60,60 L60,20 L40,20 L40,60 C25,70 15,90 15,110 L15,190 C15,210 25,220 35,220 Z"
                      fill="none"
                      stroke="hsl(var(--border))"
                      strokeWidth="4"
                    />
                    <g clipPath="url(#bottle-clip)">
                      <rect
                        x="0"
                        y={220 - (rsvpRate * 2.2)}
                        width="100"
                        height="220"
                        fill="url(#gold-gradient)"
                        style={{ transition: "y 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
                      />
                      {rsvpRate > 0 && (
                        <g style={{ color: "rgba(251, 191, 36, 0.6)" }}>
                          <circle cx="35" cy="180" r="3" className="bubble-anim" style={{ animationDelay: "0.2s" }} />
                          <circle cx="50" cy="150" r="4" className="bubble-anim" style={{ animationDelay: "0.8s" }} />
                          <circle cx="65" cy="190" r="2.5" className="bubble-anim" style={{ animationDelay: "0.5s" }} />
                          <circle cx="45" cy="100" r="3.5" className="bubble-anim" style={{ animationDelay: "1.2s" }} />
                        </g>
                      )}
                    </g>
                    <defs>
                      <clipPath id="bottle-clip">
                        <path d="M35,220 L65,220 C75,220 85,210 85,190 L85,110 C85,90 75,70 60,60 L60,20 L40,20 L40,60 C25,70 15,90 15,110 L15,190 C15,210 25,220 35,220 Z" />
                      </clipPath>
                      <linearGradient id="gold-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#b45309" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div style={{
                    position: "absolute",
                    top: "40%",
                    right: "-25px",
                    background: "hsl(var(--p))",
                    color: "white",
                    padding: "0.2rem 0.45rem",
                    borderRadius: "0.5rem",
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    boxShadow: "0 4px 10px hsl(var(--p)/0.2)"
                  }}>
                    {rsvpRate}%
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: "250px" }}>
                  <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "hsl(var(--p))", letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
                    Termómetro da Festa 🍾
                  </span>
                  <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                    {confirmedCount} de {totalGuests} Confirmados
                  </h4>
                  <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, marginTop: "0.5rem" }}>
                    {getFestiveMessage(rsvpRate)}
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Tabs */}
          <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2rem", borderBottom: "1px solid hsl(var(--border))", flexWrap: "wrap" }}>
            {tabRoutes.map(tab => (
              <Link
                key={tab.name}
                href={tab.path}
                style={{
                  padding: "1rem 0.5rem",
                  background: "none",
                  border: "none",
                  color: activeTab === tab.name ? "hsl(var(--p))" : "hsl(var(--fg2))",
                  fontWeight: 700,
                  borderBottom: activeTab === tab.name ? "2px solid hsl(var(--p))" : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  textDecoration: "none",
                  fontSize: "0.9rem",
                  touchAction: "manipulation",
                  WebkitTapHighlightColor: "transparent"
                }}
              >
                {tab.icon} {tab.label}
              </Link>
            ))}
          </div>

          {children}
        </main>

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
      </div>
    </GuestContext.Provider>
  );
}
