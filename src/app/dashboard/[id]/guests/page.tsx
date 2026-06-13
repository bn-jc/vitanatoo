"use client";
import React, { useEffect, useState, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, Users, Plus, Trash2, Check, X,
  Search, Layout, UserPlus, Phone, Loader2, Save, MoreVertical,
  ChevronRight, Calendar, Table as TableIcon, Filter, Upload, Download, FileText, ExternalLink, Copy,
  Send, MessageSquare, Eye, Clock, User
} from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests, saveGuest, deleteGuest,
  getTables, saveTable, deleteTable, getSentMessages, logWhatsAppShare,
  type Invitation, type Guest, type Table, type SentMessage
} from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import * as XLSX from "xlsx";

import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { generateSlugPath } from "@/lib/slug";

const getStatusConfig = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmado",
        color: "hsl(145 60% 50%)",
        border: "1px solid hsl(145 60% 50% / 0.2)",
        bg: "hsl(145 60% 50% / 0.06)",
        shadow: "rgba(34, 197, 94, 0.05)",
      };
    case "DECLINED":
      return {
        label: "Recusado",
        color: "hsl(350 70% 50%)",
        border: "1px solid hsl(350 70% 50% / 0.2)",
        bg: "hsl(350 70% 50% / 0.06)",
        shadow: "rgba(239, 68, 68, 0.05)",
      };
    default:
      return {
        label: "Pendente",
        color: "hsl(var(--p))",
        border: "1px solid hsl(var(--p) / 0.2)",
        bg: "hsl(var(--p) / 0.06)",
        shadow: "rgba(139, 92, 246, 0.05)",
      };
  }
};

const WhatsAppIcon = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" style={{ display: "inline-block", verticalAlign: "middle" }}>
    <path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" />
    <path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
  </svg>
);

interface RecommendationCategory {
  id: string;
  label: string;
  description: string;
  icon: string;
  templates: string[];
}

const RECOMMENDATIONS_BY_TYPE: Record<string, RecommendationCategory[]> = {
  NOT_SENT: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Mensagens com tom de respeito e sofisticação, ideal para casamentos clássicos.",
      templates: [
        "Olá *{{nome}}*, temos a honra de vos convidar para o nosso casamento. A vossa presença será muito especial para nós. Por favor, confirmem a vossa presença através do link: {{link}}",
        "Prezado(a) *{{nome}}*, é com grande alegria que o(a) convidamos para celebrar a nossa união matrimonial. Encontrará todos os detalhes e o RSVP no link: {{link}}"
      ]
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagens informais, calorosas e amigáveis, perfeitas para amigos e familiares próximos.",
      templates: [
        "Olá *{{nome}}*! O nosso grande dia está a chegar e não faria sentido sem ti. Contamos contigo? Confirma tudo aqui: {{link}}",
        "Oi *{{nome}}*! Vamos casar e tu és convidado de honra! Prepara a roupa de festa e confirma a tua presença neste link: {{link}}"
      ]
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Mensagens animadas, expressivas e cheias de energia positiva e emojis.",
      templates: [
        "Olá *{{nome}}*! 🎉 O nosso casamento está a chegar e queremos muito celebrar contigo! 🥳 Confirma a tua presença e vê os detalhes aqui: {{link}} 💖",
        "Oi *{{nome}}*! 💍✨ Chegou a hora de dar o nó! Queremos festejar muito contigo. 🥂 Clica no link para confirmares a tua presença: {{link}} 🎈"
      ]
    },
    {
      id: "romantico",
      label: "Romântico",
      icon: "💕",
      description: "Mensagens focadas na história de amor, poesia e na beleza do compromisso.",
      templates: [
        "Olá *{{nome}}*. O amor é um caminho que decidimos trilhar juntos. Queremos que faças parte deste início. Confirma a tua presença: {{link}}",
        "Querido(a) *{{nome}}*, duas vidas, um só caminho guiado pelo amor. Convidamos-te a testemunhar a nossa promessa de união. RSVP no link: {{link}}"
      ]
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagens minimalistas e diretas ao ponto, ideais para mensagens rápidas.",
      templates: [
        "Olá *{{nome}}*, o nosso convite de casamento está pronto! Confirma a tua presença no link: {{link}}",
        "Olá *{{nome}}*! Vamos casar! Clica no link para veres os detalhes e confirmares presença: {{link}}"
      ]
    }
  ],
  NUDGE: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Lembrete polido e respeitoso para confirmar a presença.",
      templates: [
        "Olá *{{nome}}*, esperamos que esteja bem. Gostaríamos de lembrar gentilmente que a data limite para confirmar a presença no nosso casamento está a aproximar-se. Por favor, efetue o RSVP no link: {{link}}",
        "Estimado(a) *{{nome}}*, solicitamos a vossa gentileza de confirmar a presença no nosso casamento até à data indicada. Os detalhes e RSVP encontram-se no link: {{link}}"
      ]
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Lembrete leve e amigável para os seus convidados mais próximos.",
      templates: [
        "Olá *{{nome}}*! Só para lembrar que precisamos de saber se vens ao nosso casamento para fechar a lista com os fornecedores. Dá-nos uma ajuda e confirma no link: {{link}}",
        "Oi *{{nome}}*! Tudo bem? Não te esqueças de confirmar a tua presença no nosso casamento! Clica no link para o RSVP rápido: {{link}}"
      ]
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Lembrete engraçado e cheio de emojis para chamar a atenção.",
      templates: [
        "Olá *{{nome}}*! ⏰ Passando rápido para lembrar de confirmar a presença no nosso casamento! Não queremos que fiques fora desta festa! 🥳 RSVP aqui: {{link}} 💖",
        "Oi *{{nome}}*! 💍 O tempo está a voar! ⏳ Confirma a tua presença no link para podermos reservar o teu lugar na pista de dança! 🥂💃 {{link}}"
      ]
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Lembrete curto e rápido.",
      templates: [
        "Olá *{{nome}}*, não te esqueças de confirmar a presença no nosso casamento. RSVP aqui: {{link}}",
        "Lembrete amigável: confirma a tua presença no nosso casamento até à data limite no link: {{link}}"
      ]
    }
  ],
  CONFIRMED: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Agradecimento e partilha de informações formais sobre as mesas ou preparativos.",
      templates: [
        "Prezado(a) *{{nome}}*, agradecemos sinceramente a confirmação da vossa presença. Partilhamos o link com o mapa de mesas e informações adicionais do evento: {{link}}",
        "Olá *{{nome}}*, muito obrigado por confirmar a presença. Pode aceder aos detalhes organizativos e ao plano de mesas através do link: {{link}}"
      ]
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagem animada agradecendo a presença confirmada.",
      templates: [
        "Olá *{{nome}}*! Que bom saber que vais estar connosco no nosso grande dia! Fica atento às novidades e vê a tua mesa no link: {{link}}",
        "Oi *{{nome}}*! Presença confirmada! Obrigado por fazeres parte disto. Vê os detalhes e o mapa de mesas aqui: {{link}}"
      ]
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Comemoração alegre com emojis pela presença confirmada.",
      templates: [
        "Eba, *{{nome}}* confirmado! 🎉💃 Mal podemos esperar para celebrar contigo! 🥳 Dá uma vista de olhos no link para veres a tua mesa: {{link}} 🥂✨",
        "Oi *{{nome}}*! 😍 Presença confirmadíssima! Preparem os sorrisos e o calçado confortável. 🍾 Vê os detalhes atualizados no link: {{link}} 🎈"
      ]
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagem curta de agradecimento.",
      templates: [
        "Olá *{{nome}}*, obrigado por confirmares presença! Acede ao link para veres o mapa de mesas: {{link}}",
        "Presença confirmada! Obrigado *{{nome}}*. Acede ao link para novidades do casamento: {{link}}"
      ]
    }
  ]
};

export default function GuestManagement() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { success, error } = useToast();

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const activeQueueLengthRef = useRef(0);

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"guests" | "tables" | "broadcast" | "logs">("guests");
  const [sharedGuestIds, setSharedGuestIds] = useState<string[]>([]);
  const [broadcastFilter, setBroadcastFilter] = useState<"NOT_SENT" | "NUDGE" | "CONFIRMED" | "ALL">("NOT_SENT");
  const [broadcastSearchTerm, setBroadcastSearchTerm] = useState("");
  const [queueIndex, setQueueIndex] = useState(0);
  const [nudgeTemplate, setNudgeTemplate] = useState("Olá *{{nome}}*! Só para lembrar que o prazo para confirmar a presença no nosso casamento está a terminar. Confirma o RSVP no link: {{link}}");
  const [infoTemplate, setInfoTemplate] = useState("Olá *{{nome}}*! Obrigado por confirmares a tua presença no nosso casamento. Acede ao link para ver o mapa de mesas e outras novidades: {{link}}");
  const [showNudgeEditor, setShowNudgeEditor] = useState(false);
  const [showTemplateDrawer, setShowTemplateDrawer] = useState(false);
  const [sentOverlayGuestId, setSentOverlayGuestId] = useState<string | null>(null);
  const [swipeHintShown, setSwipeHintShown] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [filterLoading, setFilterLoading] = useState(false);

  // Sent messages logging states
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logsSearchTerm, setLogsSearchTerm] = useState("");
  const [logsChannelFilter, setLogsChannelFilter] = useState<"ALL" | "SMS" | "WHATSAPP">("ALL");
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<number | null>(null);
  const [confettiGuestId, setConfettiGuestId] = useState<string | null>(null);
  const [expandedLogIds, setExpandedLogIds] = useState<string[]>([]);

  const handleFilterChange = (newFilter: string) => {
    setFilterLoading(true);
    setStatusFilter(newFilter);
    setTimeout(() => {
      setFilterLoading(false);
    }, 300);
  };

  const startAutoAdvance = () => setAutoAdvanceCountdown(3);
  const cancelAutoAdvance = () => setAutoAdvanceCountdown(null);

  const handleResendFromLog = (log: any) => {
    setBroadcastFilter("ALL");
    setBroadcastSearchTerm(log.guest?.name || "");
    setQueueIndex(0);
    setActiveTab("broadcast");
  };

  // Form states
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [showTableForm, setShowTableForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [guestForm, setGuestForm] = useState({ name: "", phone: "", count: 1, tableId: "" });
  const [tableForm, setTableForm] = useState({ name: "", capacity: 10 });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [guestModalTab, setGuestModalTab] = useState<'details' | 'messages'>('details');
  const [modalTemplateType, setModalTemplateType] = useState<'invite' | 'nudge' | 'info'>('invite');

  const getModalMessagePreview = (type: 'invite' | 'nudge' | 'info') => {
    const template = type === 'invite' ? waTemplate : type === 'nudge' ? nudgeTemplate : infoTemplate;
    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const guestName = guestForm.name || "";
    const path = generateSlugPath(bride, groom, guestName, editingGuestId || "");
    const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    return template.replace(/\{\{nome\}\}/g, guestName).replace(/\{\{link\}\}/g, url);
  };

  const handleModalSendWhatsApp = () => {
    const guest = guests.find(g => g.id === editingGuestId);
    if (!guest) return;
    handleShareCustomTemplate(guest, modalTemplateType);
  };



  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);

  const [expandedTables, setExpandedTables] = useState<string[]>([]);
  const toggleTableExpand = (tId: string) => {
    setExpandedTables(prev => prev.includes(tId) ? prev.filter(id => id !== tId) : [...prev, tId]);
  };

  const [waTemplate, setWaTemplate] = useState("Olá *{{nome}}*! Temos o prazer de vos convidar para o nosso casamento. Por favor confirmem a vossa presença através do link personalizado: {{link}}");
  const [wizardCategory, setWizardCategory] = useState("formal");
  const [wizardTemplateIndex, setWizardTemplateIndex] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vitanatoo_wa_template");
      if (saved) setWaTemplate(saved);

      const savedNudge = localStorage.getItem("vitanatoo_wa_nudge_template");
      if (savedNudge) setNudgeTemplate(savedNudge);

      const savedInfo = localStorage.getItem("vitanatoo_wa_info_template");
      if (savedInfo) setInfoTemplate(savedInfo);

      const savedShared = localStorage.getItem(`vitanatoo_shared_guests_${id}`);
      if (savedShared) {
        try {
          setSharedGuestIds(JSON.parse(savedShared));
        } catch (e) {
          console.error("Error parsing shared guest list", e);
        }
      }

      const hintShown = localStorage.getItem("vitanatoo_swipe_hint_shown");
      if (hintShown) setSwipeHintShown(true);
    }
  }, [id]);

  const handleSaveTemplate = (text: string) => {
    setWaTemplate(text);
    if (typeof window !== "undefined") {
      localStorage.setItem("vitanatoo_wa_template", text);
    }
  };

  const handleSaveNudgeTemplate = (text: string) => {
    setNudgeTemplate(text);
    if (typeof window !== "undefined") {
      localStorage.setItem("vitanatoo_wa_nudge_template", text);
    }
  };

  const handleSaveInfoTemplate = (text: string) => {
    setInfoTemplate(text);
    if (typeof window !== "undefined") {
      localStorage.setItem("vitanatoo_wa_info_template", text);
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

  const handleBroadcastWhatsAppShare = (g: Guest) => {
    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const path = generateSlugPath(bride, groom, g.name, g.id);
    const url = `${window.location.origin}${path}`;
    let message = waTemplate;
    if (broadcastFilter === "NUDGE") {
      message = nudgeTemplate;
    } else if (broadcastFilter === "CONFIRMED") {
      message = infoTemplate;
    } else if (broadcastFilter === "ALL") {
      const isSent = sharedGuestIds.includes(g.id);
      if (g.status === "CONFIRMED") {
        message = infoTemplate;
      } else if (isSent) {
        message = nudgeTemplate;
      } else {
        message = waTemplate;
      }
    }

    message = message.replace(/\{\{nome\}\}/g, g.name).replace(/\{\{link\}\}/g, url);

    const encodedText = encodeURIComponent(message);
    let cleanPhone = g.phone ? g.phone.replace(/\D/g, "") : "";

    if (cleanPhone.length === 9 && cleanPhone.startsWith("8")) {
      cleanPhone = "258" + cleanPhone;
    }

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    window.open(waUrl, "_blank");
    markAsShared(g.id);
    setConfettiGuestId(g.id);
    setSentOverlayGuestId(g.id);
    setTimeout(() => { setConfettiGuestId(null); setSentOverlayGuestId(null); }, 1800);
    startAutoAdvance();

    // Mark swipe hint as shown
    if (!swipeHintShown && typeof window !== "undefined") {
      setSwipeHintShown(true);
      localStorage.setItem("vitanatoo_swipe_hint_shown", "1");
    }

    logWhatsAppShare(g.id, message)
      .then(() => {
        if (activeTab === "logs") loadLogs();
      })
      .catch(err => console.error("Error logging whatsapp share", err));

    setTimeout(() => {
      success(`✅ Mensagem aberta para ${g.name}!`);
    }, 100);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;

    const diffX = e.changedTouches[0].clientX - touchStartX.current;
    const diffY = e.changedTouches[0].clientY - touchStartY.current;

    // Trigger swipe if horizontal displacement passes threshold
    if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) {
        // Swipe Right -> Previous
        if (queueIndex > 0) {
          setQueueIndex(prev => prev - 1);
        }
      } else {
        // Swipe Left -> Next
        if (queueIndex < activeQueue.length - 1) {
          setQueueIndex(prev => prev + 1);
        }
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleShareCustomTemplate = (g: Guest, type: 'invite' | 'nudge' | 'info') => {
    const template = type === 'invite' ? waTemplate : type === 'nudge' ? nudgeTemplate : infoTemplate;
    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const path = generateSlugPath(bride, groom, g.name, g.id);
    const url = `${window.location.origin}${path}`;
    let message = template.replace(/\{\{nome\}\}/g, g.name).replace(/\{\{link\}\}/g, url);

    const encodedText = encodeURIComponent(message);
    let cleanPhone = g.phone ? g.phone.replace(/\D/g, "") : "";

    if (cleanPhone.length === 9 && cleanPhone.startsWith("8")) {
      cleanPhone = "258" + cleanPhone;
    }

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    window.open(waUrl, "_blank");
    markAsShared(g.id);

    logWhatsAppShare(g.id, message)
      .then(() => {
        if (activeTab === "logs") loadLogs();
      })
      .catch(err => console.error("Error logging whatsapp share", err));

    setTimeout(() => {
      success(`Mensagem enviada para ${g.name}!`);
    }, 100);
  };

  const handleCopyGuestLink = (g: Guest) => {
    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const path = generateSlugPath(bride, groom, g.name, g.id);
    const url = `${window.location.origin}${path}`;
    navigator.clipboard.writeText(url);
    success("Link do convite copiado!");
  };

  const handleToggleSentState = (gId: string) => {
    const isSent = sharedGuestIds.includes(gId);
    if (isSent) {
      setSharedGuestIds(prev => {
        const next = prev.filter(x => x !== gId);
        if (typeof window !== "undefined") {
          localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(next));
        }
        return next;
      });
      success("Marcado como Não Enviado.");
    } else {
      markAsShared(gId);
      success("Marcado como Enviado.");
    }
  };

  const handleBroadcastFilterChange = (filter: typeof broadcastFilter) => {
    setBroadcastFilter(filter);
    setQueueIndex(0);
    setAutoAdvanceCountdown(null);
    const activeRecs = RECOMMENDATIONS_BY_TYPE[filter] || RECOMMENDATIONS_BY_TYPE.NOT_SENT;
    if (!activeRecs.some(c => c.id === wizardCategory)) {
      setWizardCategory(activeRecs[0]?.id || "formal");
    }
    setWizardTemplateIndex(0);
  };

  const activeQueue = React.useMemo(() => {
    let queue: Guest[] = [];
    if (broadcastFilter === "NOT_SENT") {
      queue = guests.filter(g => g.status?.toUpperCase() === "PENDING" && !sharedGuestIds.includes(g.id));
    } else if (broadcastFilter === "NUDGE") {
      queue = guests.filter(g => g.status?.toUpperCase() === "PENDING" && sharedGuestIds.includes(g.id));
    } else if (broadcastFilter === "CONFIRMED") {
      queue = guests.filter(g => g.status?.toUpperCase() === "CONFIRMED");
    } else if (broadcastFilter === "ALL") {
      queue = guests;
    }

    if (broadcastSearchTerm.trim()) {
      const term = broadcastSearchTerm.toLowerCase();
      queue = queue.filter(g => 
        g.name.toLowerCase().includes(term) || 
        (g.phone && g.phone.includes(term))
      );
    }
    return queue;
  }, [guests, sharedGuestIds, broadcastFilter, broadcastSearchTerm]);

  useEffect(() => {
    if (activeQueue.length > 0 && queueIndex >= activeQueue.length) {
      setQueueIndex(activeQueue.length - 1);
    }
  }, [activeQueue.length, queueIndex]);

  const currentGuest = activeQueue[queueIndex] || null;

  const handleWhatsAppShare = (g: Guest) => {
    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const path = generateSlugPath(bride, groom, g.name, g.id);
    const url = `${window.location.origin}${path}`;
    let message = waTemplate;
    message = message.replace(/\{\{nome\}\}/g, g.name);
    message = message.replace(/\{\{link\}\}/g, url);

    const encodedText = encodeURIComponent(message);
    let cleanPhone = g.phone ? g.phone.replace(/\D/g, "") : "";

    // Auto-prepend country code in Mozambique (starts with 8x, 9 digits)
    if (cleanPhone.length === 9 && cleanPhone.startsWith("8")) {
      cleanPhone = "258" + cleanPhone;
    }

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    window.open(waUrl, "_blank");
    markAsShared(g.id);

    logWhatsAppShare(g.id, message)
      .then(() => {
        if (activeTab === "logs") loadLogs();
      })
      .catch(err => console.error("Error logging whatsapp share", err));
  };

  const handleExportMassSendingCSV = () => {
    if (activeQueue.length === 0) {
      error("A fila de trabalho está vazia.");
      return;
    }

    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const origin = typeof window !== "undefined" ? window.location.origin : "https://vitana.rsvp";

    // Header row with UTF-8 BOM
    let csvContent = "\uFEFF";
    csvContent += "Nome,Telefone,Link do Convite,Mensagem\n";

    activeQueue.forEach(g => {
      const path = generateSlugPath(bride, groom, g.name, g.id);
      const url = `${origin}${path}`;
      
      let finalMsg = waTemplate;
      if (broadcastFilter === "NUDGE") {
        finalMsg = nudgeTemplate;
      } else if (broadcastFilter === "CONFIRMED") {
        finalMsg = infoTemplate;
      } else if (broadcastFilter === "ALL") {
        const isSent = sharedGuestIds.includes(g.id);
        if (g.status === "CONFIRMED") {
          finalMsg = infoTemplate;
        } else if (isSent) {
          finalMsg = nudgeTemplate;
        } else {
          finalMsg = waTemplate;
        }
      }

      finalMsg = finalMsg.replace(/\{\{nome\}\}/g, g.name).replace(/\{\{link\}\}/g, url);

      // Escape fields for CSV
      const escapedName = `"${g.name.replace(/"/g, '""')}"`;
      const escapedPhone = `"${(g.phone || '').replace(/"/g, '""')}"`;
      const escapedUrl = `"${url.replace(/"/g, '""')}"`;
      const escapedMsg = `"${finalMsg.replace(/"/g, '""')}"`;

      csvContent += `${escapedName},${escapedPhone},${escapedUrl},${escapedMsg}\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = downloadUrl;
    
    const filterLabel = 
      broadcastFilter === "NOT_SENT" ? "novos_envios" : 
      broadcastFilter === "NUDGE" ? "lembretes" : 
      broadcastFilter === "CONFIRMED" ? "confirmados" : 
      "todos";
    
    a.setAttribute("download", `vitana_envio_massa_${filterLabel}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);
    success("Fila de envio exportada com sucesso!");
  };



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

  useEffect(() => {
    if (activeTab === "logs") {
      loadLogs();
    }
  }, [activeTab, id]);

  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (filterParam) {
      handleFilterChange(filterParam);
    }
    const tabParam = searchParams.get("tab");
    if (tabParam === "tables" || tabParam === "guests" || tabParam === "broadcast" || tabParam === "logs") {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  useEffect(() => {
    activeQueueLengthRef.current = activeQueue.length;
  }, [activeQueue]);

  useEffect(() => {
    if (autoAdvanceCountdown === null) return;
    if (autoAdvanceCountdown === 0) {
      setQueueIndex(prev => Math.min(prev + 1, Math.max(0, activeQueueLengthRef.current - 1)));
      setAutoAdvanceCountdown(null);
      return;
    }
    const timer = setTimeout(() => {
      setAutoAdvanceCountdown(prev => prev !== null ? prev - 1 : null);
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoAdvanceCountdown]);

  const handleOpenCreate = () => {
    setGuestForm({ name: "", phone: "", count: 1, tableId: "" });
    setEditingGuestId(null);
    setGuestModalTab('details');
    setShowGuestForm(true);
  };
  const handleOpenEdit = (guest: Guest) => {
    router.push(`/dashboard/${id}/guests/${guest.id}`);
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim()) return;

    if (editingGuestId) {
      const existing = guests.find(g => g.id === editingGuestId);
      if (!existing) return;

      const updatedGuest: any = {
        ...existing,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        tableId: guestForm.tableId || undefined
      };

      const saved = await saveGuest(updatedGuest);
      if (saved) {
        setGuests(prev => prev.map(g => g.id === editingGuestId ? saved : g));
        setGuestForm({ name: "", phone: "", count: 1, tableId: "" });
        setEditingGuestId(null);
        setShowGuestForm(false);
        success("Convidado atualizado!");
      }
    } else {
      const newGuest: any = {
        invitationId: id as string,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        status: "PENDING",
        tableId: guestForm.tableId || undefined
      };

      const saved = await saveGuest(newGuest);
      if (saved) {
        setGuests(prev => [...prev, saved]);
        setGuestForm({ name: "", phone: "", count: 1, tableId: "" });
        setShowGuestForm(false);
        success("Convidado adicionado!");
      }
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableForm.name.trim()) return;

    const newTable: any = {
      invitationId: id as string,
      name: tableForm.name,
      capacity: tableForm.capacity
    };

    const saved = await saveTable(newTable);
    if (saved) {
      setTables(prev => [...prev, saved]);
      setTableForm({ name: "", capacity: 10 });
      setShowTableForm(false);
      success("Mesa criada!");
    }
  };

  const handleToggleStatus = async (gId: string) => {
    if (!inv?.isPaid) {
      setConfirmModal({
        show: true,
        title: "Ativação Necessária 💳",
        description: "Este convite encontra-se com o pagamento pendente. Por favor, ative o seu convite para poder alterar o status de presença (RSVP) dos convidados.",
        confirmText: "Efetuar Pagamento",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }
    const g = guests.find(x => x.id === gId);
    if (!g) return;
    let newStatus: 'PENDING' | 'CONFIRMED' | 'DECLINED' = 'PENDING';
    if (g.status === 'PENDING') newStatus = 'CONFIRMED';
    else if (g.status === 'CONFIRMED') newStatus = 'DECLINED';
    else if (g.status === 'DECLINED') newStatus = 'PENDING';

    const statusLabels: Record<string, string> = {
      PENDING: 'Pendente',
      CONFIRMED: 'Confirmado',
      DECLINED: 'Recusado'
    };

    setConfirmModal({
      show: true,
      title: "Alterar Status do Convidado?",
      description: `Deseja alterar o status de "${g.name}" de "${statusLabels[g.status] || g.status}" para "${statusLabels[newStatus]}"?`,
      onConfirm: async () => {
        const updated = await saveGuest({ ...g, status: newStatus });
        if (updated) {
          setGuests(prev => prev.map(x => x.id === gId ? updated : x));
          success("Status do convidado atualizado!");
        }
      }
    });
  };

  const handleDeleteGuest = (gId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(gId);
        if (ok) {
          setGuests(prev => prev.filter(g => g.id !== gId));
          success("Convidado removido.");
        }
      }
    });
  };

  const handleDeleteTable = (tId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover Mesa",
      description: "Tem a certeza que deseja remover esta mesa? Os convidados associados ficarão sem mesa.",
      onConfirm: async () => {
        const ok = await deleteTable(tId);
        if (ok) {
          setTables(prev => prev.filter(t => t.id !== tId));
          setGuests(prev => prev.map(g => g.tableId === tId ? { ...g, tableId: undefined } : g));
          success("Mesa removida.");
        }
      }
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      show: true,
      title: "Remover Selecionados",
      description: `Tem a certeza que deseja remover os ${selectedIds.length} convidados selecionados permanentemente?`,
      onConfirm: async () => {
        for (const gid of selectedIds) {
          await deleteGuest(gid);
        }
        setGuests(prev => prev.filter(g => !selectedIds.includes(g.id)));
        setSelectedIds([]);
        success("Convidados removidos.");
      }
    });
  };

  const handleBulkStatus = async (status: 'CONFIRMED' | 'PENDING') => {
    if (!inv?.isPaid) {
      setConfirmModal({
        show: true,
        title: "Ativação Necessária 💳",
        description: "Este convite encontra-se com o pagamento pendente. Por favor, ative o seu convite para poder alterar o status de presença (RSVP) dos convidados.",
        confirmText: "Efetuar Pagamento",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }
    if (selectedIds.length === 0) return;
    const updatedGuests: any[] = [];
    for (const gid of selectedIds) {
      const g = guests.find(x => x.id === gid);
      if (g) {
        const updated = await saveGuest({ ...g, status });
        if (updated) updatedGuests.push(updated);
      }
    }
    setGuests(prev => prev.map(g => {
      const found = updatedGuests.find(ug => ug.id === g.id);
      return found || g;
    }));
    setSelectedIds([]);
    success("Status atualizado!");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredGuests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredGuests.map(g => g.id));
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) {
          error("Ficheiro inválido ou sem folhas de cálculo.");
          return;
        }

        const rows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
        if (rows.length === 0) {
          error("O ficheiro está vazio.");
          return;
        }

        const firstCell = rows[0] && rows[0][0] ? String(rows[0][0]).toLowerCase() : "";
        const startIndex = firstCell.includes("nome") ? 1 : 0;

        const addedGuests: Guest[] = [];
        let currentTables = [...tables];

        for (let i = startIndex; i < rows.length; i++) {
          const row = rows[i] || [];
          const name = row[0] ? String(row[0]).trim() : "";
          const phone = row[1] ? String(row[1]).trim() : "";
          const countStr = row[2] ? String(row[2]).trim() : "";
          const tableName = row[3] ? String(row[3]).trim() : "";

          if (!name) continue;

          const count = parseInt(countStr) || 1;
          let tableId = undefined;

          if (tableName) {
            let table = currentTables.find(t => t.name.toLowerCase() === tableName.toLowerCase());
            if (!table) {
              // Auto-create missing table on the fly!
              const created = await saveTable({
                invitationId: id as string,
                name: tableName,
                capacity: 10
              } as any);
              if (created) {
                currentTables.push(created);
                table = created;
              }
            }
            if (table) tableId = table.id;
          }

          const g: any = {
            invitationId: id as string,
            name,
            phone: phone || "",
            count,
            status: "PENDING",
            tableId
          };
          const saved = await saveGuest(g);
          if (saved) addedGuests.push(saved);
        }

        setTables(currentTables);
        setGuests(prev => [...prev, ...addedGuests]);
        success(`${addedGuests.length} convidados adicionados!`);
      } catch (err) {
        console.error("Error parsing bulk upload:", err);
        error("Erro ao processar o ficheiro. Certifique-se de que é um formato válido (.csv, .xls ou .xlsx).");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const downloadCSVTemplate = () => {
    const csv = "Nome,Telefone,Pessoas,Mesa\nJoão Silva,841234567,2,Mesa 1\nMaria Oliveira,,1,Mesa 2";
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'template_convidados.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filteredGuests = guests
    .filter(g => {
      if (statusFilter === "CONFIRMED") return g.status === "CONFIRMED";
      if (statusFilter === "PENDING") return g.status === "PENDING";
      if (statusFilter === "DECLINED") return g.status === "DECLINED";
      return true;
    })
    .filter(g =>
      g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.phone?.includes(searchTerm)
    );

  const testGuest = guests.length > 0 ? [...guests].sort((a, b) => {
    const t1 = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const t2 = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return t1 - t2;
  })[0] : null;
  const testGuestId = testGuest?.id;

  if (loading || !inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        @media (max-width: 768px) {
          .guests-stats-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
          }
          .guests-stats-grid > div {
            padding: 0.85rem !important;
          }
          .guests-actions-row {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 1rem !important;
          }
          .guests-search-container {
            max-width: 100% !important;
            width: 100% !important;
          }
          .guests-buttons-row {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
            width: 100% !important;
          }
          .guests-buttons-row .btn {
            width: 100% !important;
            justify-content: center !important;
            font-size: 0.8rem !important;
            padding: 0.65rem 0.5rem !important;
          }
          .guests-buttons-row .btn-primary {
            grid-column: span 2 !important;
            font-size: 0.875rem !important;
            padding: 0.8rem 1rem !important;
          }
          .modal-container {
            padding: 1.5rem !important;
            border-radius: 1.5rem !important;
          }
          .bulk-bar-container {
            padding: 0.75rem 1rem !important;
            flex-direction: column !important;
            align-items: center !important;
            gap: 0.75rem !important;
            border-radius: 1.25rem !important;
          }
          .bulk-bar-actions {
            width: 100% !important;
            justify-content: space-around !important;
          }
          .bulk-btn-text {
            display: none !important;
          }
          .desktop-table-only {
            display: none !important;
          }
          .mobile-list-only {
            display: flex !important;
            flex-direction: column !important;
            gap: 0.85rem !important;
            margin-bottom: 2.5rem !important;
          }
          .broadcast-cats-grid {
            grid-template-columns: 1fr !important;
            gap: 0.75rem !important;
          }
          .broadcast-cat-card {
            padding: 1.15rem !important;
          }
          .broadcast-editor-header {
            flex-wrap: wrap !important;
            gap: 0.5rem !important;
          }
          .queue-card {
            padding: 1.25rem !important;
            gap: 1.25rem !important;
          }
          .queue-actions-row {
            flex-direction: column !important;
            gap: 0.75rem !important;
          }
          .queue-action-btn {
            min-width: 0 !important;
            width: 100% !important;
          }
          .queue-pagination-row {
            gap: 0.5rem !important;
          }
          .queue-page-btn {
            padding: 0.5rem 0.75rem !important;
            font-size: 0.8rem !important;
            flex: 1 !important;
            justify-content: center !important;
          }
        }

        /* Modern & Premium Desktop & Common enhancements */
        .guests-search-container .input {
          border-radius: 1rem !important;
          background: hsl(var(--card)) !important;
          border: 1px solid hsl(var(--border)) !important;
          transition: all 0.2s ease !important;
          box-shadow: 0 4px 15px rgba(0,0,0,0.01) !important;
        }
        .guests-search-container .input:focus {
          border-color: hsl(var(--p)) !important;
          box-shadow: 0 0 0 4px hsl(var(--p) / 0.12) !important;
          background: hsl(var(--bg)) !important;
        }
        .custom-checkbox {
          appearance: none !important;
          -webkit-appearance: none !important;
          width: 1.25rem !important;
          height: 1.25rem !important;
          border: 2px solid hsl(var(--border)) !important;
          border-radius: 0.45rem !important;
          background: hsl(var(--card)) !important;
          cursor: pointer !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
          position: relative !important;
        }
        .custom-checkbox:checked {
          background: hsl(var(--p)) !important;
          border-color: hsl(var(--p)) !important;
        }
        .custom-checkbox:checked::after {
          content: "" !important;
          display: block !important;
          width: 0.35rem !important;
          height: 0.6rem !important;
          border: solid white !important;
          border-width: 0 2px 2px 0 !important;
          transform: rotate(45deg) translate(-1px, -1.5px) !important;
          box-sizing: border-box !important;
        }
        .custom-checkbox:focus-visible {
          outline: 2px solid hsl(var(--p)) !important;
          outline-offset: 2px !important;
        }
        .data-table tbody tr {
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
        }
        .data-table tbody tr:hover {
          background: hsl(var(--fg)/0.015) !important;
        }
        @keyframes pulse {
          0% {
            transform: scale(0.9);
            box-shadow: 0 0 0 0 currentColor;
            opacity: 0.8;
          }
          70% {
            transform: scale(1.15);
            box-shadow: 0 0 0 6px rgba(0, 0, 0, 0);
            opacity: 1;
          }
          100% {
            transform: scale(0.9);
            box-shadow: 0 0 0 0 rgba(0, 0, 0, 0);
            opacity: 0.8;
          }
        }
        @keyframes bubbleUp {
          0% {
            transform: translateY(0) scale(0.8);
            opacity: 0;
          }
          50% {
            opacity: 0.8;
          }
          100% {
            transform: translateY(-80px) scale(1.2);
            opacity: 0;
          }
        }
        .bubble-anim {
          animation: bubbleUp 3s infinite linear;
          transform-origin: center;
        }
        @keyframes confettiBurst {
          0% { transform: translate(0, 0) scale(1.2); opacity: 1; }
          100% { transform: translate(var(--tx, 30px), var(--ty, -40px)) scale(0.2); opacity: 0; }
        }
        @keyframes sendPulseRing {
          0% { transform: scale(0.85); opacity: 0.8; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile">
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
              <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
            <button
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
                  setActiveTab("guests");
                  handleFilterChange(s.filter);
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
                  {/* Contorno da Garrafa */}
                  <path
                    d="M35,220 L65,220 C75,220 85,210 85,190 L85,110 C85,90 75,70 60,60 L60,20 L40,20 L40,60 C25,70 15,90 15,110 L15,190 C15,210 25,220 35,220 Z"
                    fill="none"
                    stroke="hsl(var(--border))"
                    strokeWidth="4"
                  />
                  {/* Líquido Dourado com Mascaramento de Progresso */}
                  <g clipPath="url(#bottle-clip)">
                    <rect
                      x="0"
                      y={220 - (rsvpRate * 2.2)} // O líquido sobe dinamicamente
                      width="100"
                      height="220"
                      fill="url(#gold-gradient)"
                      style={{ transition: "y 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                    {/* Bolhas dinâmicas flutuando */}
                    {rsvpRate > 0 && (
                      <g style={{ color: "rgba(251, 191, 36, 0.6)" }}>
                        <circle cx="35" cy="180" r="3" className="bubble-anim" style={{ animationDelay: "0.2s" }} />
                        <circle cx="50" cy="150" r="4" className="bubble-anim" style={{ animationDelay: "0.8s" }} />
                        <circle cx="65" cy="190" r="2.5" className="bubble-anim" style={{ animationDelay: "0.5s" }} />
                        <circle cx="45" cy="100" r="3.5" className="bubble-anim" style={{ animationDelay: "1.2s" }} />
                      </g>
                    )}
                  </g>
                  {/* ClipPath para conter o líquido no formato da garrafa */}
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
                {/* Balão flutuante com a percentagem ao lado */}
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

              {/* Informação e Mensagem de Progresso */}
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
          <button
            onClick={() => setActiveTab("guests")}
            style={{ padding: "1rem 0.5rem", background: "none", border: "none", color: activeTab === "guests" ? "hsl(var(--p))" : "hsl(var(--fg2))", fontWeight: 700, borderBottom: activeTab === "guests" ? "2px solid hsl(var(--p))" : "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
          >
            <Users size={18} /> Convidados ({guests.length})
          </button>
          <button
            onClick={() => setActiveTab("tables")}
            style={{ padding: "1rem 0.5rem", background: "none", border: "none", color: activeTab === "tables" ? "hsl(var(--p))" : "hsl(var(--fg2))", fontWeight: 700, borderBottom: activeTab === "tables" ? "2px solid hsl(var(--p))" : "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
          >
            <TableIcon size={18} /> Mesas ({tables.length})
          </button>
          <button
            onClick={() => setActiveTab("broadcast")}
            style={{ padding: "1rem 0.5rem", background: "none", border: "none", color: activeTab === "broadcast" ? "hsl(var(--p))" : "hsl(var(--fg2))", fontWeight: 700, borderBottom: activeTab === "broadcast" ? "2px solid hsl(var(--p))" : "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
          >
            <Send size={18} /> Assistente de Envio
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            style={{ padding: "1rem 0.5rem", background: "none", border: "none", color: activeTab === "logs" ? "hsl(var(--p))" : "hsl(var(--fg2))", fontWeight: 700, borderBottom: activeTab === "logs" ? "2px solid hsl(var(--p))" : "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
          >
            <Clock size={18} /> Histórico de Envios
          </button>
        </div>

        {/* GUESTS TAB */}
        {activeTab === "guests" && (
          <div className="anim-up">
            {filterLoading ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "35vh", gap: "1rem", marginTop: "2rem" }}>
                <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={36} />
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontWeight: 500 }}>A filtrar convidados...</p>
              </div>
            ) : (
              <>


                {(!inv.isPaid || inv.status !== "PUBLISHED") && (
                  <div className="glass" style={{
                    background: "linear-gradient(135deg, hsl(var(--p)/0.03), hsl(var(--p)/0.07))",
                    border: "1px solid hsl(var(--p)/0.2)",
                    borderRadius: "1.25rem",
                    padding: "1.25rem",
                    marginBottom: "1.5rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1.25rem",
                    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
                    flexWrap: "wrap"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1, minWidth: "280px" }}>
                      <span style={{ fontSize: "1.3rem" }}>⚠️</span>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                        <h5 style={{ margin: 0, fontWeight: 700, fontSize: "0.9rem", color: "hsl(var(--fg))" }}>
                          {!inv.isPaid ? "Ativação Necessária" : "Publicação Necessária"}
                        </h5>
                        <p style={{ margin: 0, fontSize: "0.82rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
                          {!inv.isPaid 
                            ? "Faça o pagamento para poder enviar os convites individuais aos convidados."
                            : "Altere o estado do convite para Publicado para poder enviar os convites individuais aos convidados."
                          }
                        </p>
                      </div>
                    </div>
                    {!inv.isPaid && (
                      <Link 
                        href={`/dashboard/${id}/upgrade`}
                        className="btn btn-primary"
                        style={{ color: "white", padding: "0.55rem 1rem", fontSize: "0.82rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}
                      >
                        💳 Efetuar Pagamento
                      </Link>
                    )}
                  </div>
                )}

                <div className="guests-actions-row" style={{ display: "flex", justifyContent: "space-between", gap: "1rem", marginBottom: "2rem", flexWrap: "wrap" }}>
                  <div className="input-wrap guests-search-container" style={{ maxWidth: 400, flex: 1 }}>
                    <Search className="input-icon" size={17} />
                    <input type="text" placeholder="Procurar convidados..." className="input" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                  </div>
                  <div className="guests-buttons-row" style={{ display: "flex", gap: "0.75rem" }}>
                    <button className="btn btn-ghost" style={{ fontSize: "0.85rem" }} onClick={downloadCSVTemplate}>
                      <Download size={16} /> Template CSV
                    </button>
                    <div style={{ position: "relative" }}>
                      <button className="btn btn-ghost" style={{ fontSize: "0.85rem" }}>
                        <Upload size={16} /> Bulk Upload (Excel/CSV)
                      </button>
                      <input type="file" accept=".csv, .xls, .xlsx" onChange={handleBulkUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} title="Carregar ficheiro CSV ou Excel" />
                    </div>
                    <button className="btn btn-primary" style={{ color: "white" }} onClick={handleOpenCreate}>
                      <UserPlus size={18} /> Adicionar Convidado
                    </button>
                  </div>
                </div>

                {guests.length === 0 ? (
                  <div style={{
                    textAlign: "center",
                    padding: "5rem 2rem",
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "1.75rem",
                    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
                    marginTop: "1rem",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "1.25rem"
                  }}>
                    <div style={{
                      width: "4.5rem",
                      height: "4.5rem",
                      borderRadius: "50%",
                      background: "hsl(var(--p)/0.1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "hsl(var(--p))"
                    }}>
                      <Users size={32} />
                    </div>
                    <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.40rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                      A sua lista de convidados está vazia
                    </h3>
                    <p style={{ color: "hsl(var(--fg2))", maxWidth: "480px", margin: 0, fontSize: "0.9rem", lineHeight: 1.6 }}>
                      {!inv.isPaid ? (
                        <span>
                          Adicione o seu primeiro convidado. O link personalizado dele ficará ativo como <strong>Convite de Teste (Teste de Fluxo)</strong>, permitindo-lhe experimentar o RSVP, mural e lista de presentes gratuitamente antes de ativar o convite!
                        </span>
                      ) : (
                        <span>
                          Adicione os seus convidados para poder partilhar os links personalizados, gerir a mesa de cada um e acompanhar as confirmações.
                        </span>
                      )}
                    </p>
                    <button className="btn btn-primary" style={{ color: "white", padding: "0.75rem 2rem", marginTop: "0.5rem" }} onClick={handleOpenCreate}>
                      <UserPlus size={18} /> Adicionar Primeiro Convidado
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="glass glass-table-container desktop-table-only" style={{ overflowX: "auto", borderRadius: "1.5rem" }}>
                  <table className="data-table" style={{ width: "100%", minWidth: "1000px", borderCollapse: "collapse", textAlign: "left" }}>
                    <thead>
                      <tr style={{ background: "hsl(var(--card2))", borderBottom: "1px solid hsl(var(--border))" }}>
                        <th style={{ padding: "1.25rem 1.5rem", width: "50px" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                            <input
                              className="custom-checkbox"
                              type="checkbox"
                              checked={selectedIds.length > 0 && selectedIds.length === filteredGuests.length}
                              onChange={toggleSelectAll}
                              style={{ cursor: "pointer", touchAction: "manipulation" }}
                            />
                          </div>
                        </th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Nome</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Contacto</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Pessoas</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Mesa</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Status</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Visualizações</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Convite Individual</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))", textAlign: "right" }}>Acções</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredGuests.map(g => (
                        <tr
                          key={g.id}
                          onClick={(e) => {
                            const target = e.target as HTMLElement;
                            if (
                              target.closest("input") ||
                              target.closest("select") ||
                              target.closest("button") ||
                              target.closest("a")
                            ) {
                              return;
                            }
                            handleOpenEdit(g);
                          }}
                          style={{
                            borderBottom: "1px solid hsl(var(--border))",
                            background: selectedIds.includes(g.id) ? "hsl(var(--p)/0.05)" : "transparent",
                            cursor: "pointer"
                          }}
                        >
                          <td style={{ padding: "1.25rem 1.5rem" }} data-label="Selecionar">
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                              <input
                                className="custom-checkbox"
                                type="checkbox"
                                checked={selectedIds.includes(g.id)}
                                onChange={() => toggleSelect(g.id)}
                                style={{ cursor: "pointer", touchAction: "manipulation" }}
                              />
                            </div>
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem", fontWeight: 600 }} data-label="Nome">
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                              <span>{g.name}</span>
                              {!inv.isPaid && g.id === testGuestId && (
                                <span style={{ background: "hsl(145 60% 50% / 0.15)", color: "hsl(145 60% 45%)", fontSize: "0.68rem", padding: "0.15rem 0.5rem", borderRadius: "999px", fontWeight: 700 }} title="Este convite pessoal está ativo para testar as funcionalidades do convite.">Teste de Fluxo</span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem", color: "hsl(var(--fg2))", fontSize: "0.9rem" }} data-label="Contacto">{g.phone || "—"}</td>
                          <td style={{ padding: "1.25rem 1.5rem" }} data-label="Pessoas">
                            <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "hsl(var(--card2))", fontSize: "0.85rem", fontWeight: 600 }}>{g.count}</span>
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem" }} data-label="Mesa">
                            <select
                              className="input"
                              style={{ padding: "0.35rem 0.75rem", height: "auto", width: "auto", fontSize: "0.85rem", borderRadius: "0.75rem", background: "hsl(var(--bg2))", border: "1px solid hsl(var(--border))" }}
                              value={g.tableId || ""}
                              onChange={async (e) => {
                                const updated = await saveGuest({ ...g, tableId: e.target.value || undefined });
                                if (updated) {
                                  setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
                                }
                              }}
                            >
                              <option value="">Sem Mesa</option>
                              {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem" }} data-label="Status">
                            {(() => {
                              const config = getStatusConfig(g.status);
                              return (
                                <button
                                  onClick={() => handleToggleStatus(g.id)}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.5rem",
                                    padding: "0.45rem 0.85rem",
                                    borderRadius: "999px",
                                    border: config.border,
                                    cursor: "pointer",
                                    fontSize: "0.75rem",
                                    fontWeight: 700,
                                    background: config.bg,
                                    color: config.color,
                                    transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                                    boxShadow: "0 2px 8px " + config.shadow,
                                    touchAction: "manipulation",
                                    WebkitTapHighlightColor: "transparent"
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 6,
                                      height: 6,
                                      borderRadius: "50%",
                                      background: config.color,
                                      boxShadow: "0 0 8px " + config.color,
                                      animation: "pulse 2s infinite"
                                    }}
                                  />
                                  {config.label}
                                </button>
                              );
                            })()}
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem" }} data-label="Visualizações">
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.85rem", color: g.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2))", fontWeight: g.openedCount ? 700 : 500 }} title={`${g.openedCount ?? 0} visualizações`}>
                              <Eye size={14} /> {g.openedCount ?? 0}
                            </span>
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem" }} data-label="Convite">
                            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                              {sharedGuestIds.includes(g.id) && (
                                <span style={{
                                  fontSize: "0.65rem", fontWeight: 700,
                                  color: "hsl(145 60% 42%)",
                                  background: "hsl(145 60% 50%/0.1)",
                                  border: "1px solid hsl(145 60% 50%/0.2)",
                                  borderRadius: "999px",
                                  padding: "0.2rem 0.5rem",
                                  display: "inline-flex", alignItems: "center", gap: "0.2rem",
                                  flexShrink: 0, whiteSpace: "nowrap"
                                }}>✓ Enviado</span>
                              )}
                              <button
                                className="btn btn-ghost"
                                disabled={!inv.isPaid && g.id !== testGuestId}
                                style={{
                                  padding: "0.5rem",
                                  fontSize: "0.75rem",
                                  background: copiedId === g.id ? "hsl(145 60% 50% / 0.1)" : "hsl(var(--bg2))",
                                  color: copiedId === g.id ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
                                  border: "1px solid hsl(var(--border))",
                                  borderRadius: "0.75rem",
                                  transition: "all 0.2s ease",
                                  opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                                  cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                                }}
                                onClick={() => {
                                  const bride = inv?.brideName || "";
                                  const groom = inv?.groomName || "";
                                  const path = generateSlugPath(bride, groom, g.name, g.id);
                                  const url = `${window.location.origin}${path}`;
                                  navigator.clipboard.writeText(url);
                                  setCopiedId(g.id);
                                  setTimeout(() => setCopiedId(null), 2000);
                                  success("Link copiado!");
                                }}
                                title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "Copiar Link"}
                              >
                                {copiedId === g.id ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                              <button
                                className="btn btn-ghost"
                                disabled={!inv.isPaid && g.id !== testGuestId}
                                style={{
                                  padding: "0.5rem",
                                  fontSize: "0.75rem",
                                  background: "hsl(145 60% 50% / 0.08)",
                                  color: "hsl(145 60% 45%)",
                                  border: "1px solid hsl(145 60% 50% / 0.2)",
                                  borderRadius: "0.75rem",
                                  transition: "all 0.2s ease",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                                  cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                                }}
                                onClick={() => handleWhatsAppShare(g)}
                                title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "Enviar por WhatsApp"}
                              >
                                <WhatsAppIcon size={14} />
                              </button>

                              {!inv.isPaid && g.id !== testGuestId ? (
                                <button
                                  className="btn btn-ghost"
                                  disabled
                                  style={{
                                    padding: "0.5rem",
                                    fontSize: "0.75rem",
                                    background: "hsl(var(--bg2))",
                                    color: "hsl(var(--fg2))",
                                    border: "1px solid hsl(var(--border))",
                                    borderRadius: "0.75rem",
                                    transition: "all 0.2s ease",
                                    opacity: 0.5,
                                    cursor: "not-allowed",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                  }}
                                  title="Ativação necessária"
                                >
                                  <ExternalLink size={14} />
                                </button>
                              ) : (
                                <a
                                  href={`${generateSlugPath(inv?.brideName || "", inv?.groomName || "", g.name, g.id)}`}
                                  target="_blank"
                                  className="btn btn-ghost"
                                  style={{
                                    padding: "0.5rem",
                                    fontSize: "0.75rem",
                                    textDecoration: "none",
                                    background: "hsl(var(--bg2))",
                                    color: "hsl(var(--fg2))",
                                    border: "1px solid hsl(var(--border))",
                                    borderRadius: "0.75rem",
                                    transition: "all 0.2s ease"
                                  }}
                                  title="Ver Convite"
                                >
                                  <ExternalLink size={14} />
                                </a>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: "1.25rem 1.5rem", textAlign: "right" }} data-label="Acções">
                            <button className="btn btn-ghost" style={{ color: "hsl(var(--error))", padding: "0.5rem", background: "hsl(var(--error)/0.05)", border: "1px solid hsl(var(--error)/0.1)", borderRadius: "0.75rem" }} onClick={() => handleDeleteGuest(g.id)}>
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Guest List */}
                <div className="mobile-list-only" style={{ display: "none" }}>
                  {filteredGuests.map(g => (
                    <div
                      key={g.id}
                      className="glass"
                      onClick={(e) => {
                        const target = e.target as HTMLElement;
                        if (
                          target.closest("input") ||
                          target.closest("select") ||
                          target.closest("button") ||
                          target.closest("a")
                        ) {
                          return;
                        }
                        handleOpenEdit(g);
                      }}
                      style={{
                        padding: "1.25rem",
                        borderRadius: "1.25rem",
                        border: `1px solid ${selectedIds.includes(g.id) ? 'hsl(var(--p)/0.4)' : 'hsl(var(--border))'}`,
                        background: selectedIds.includes(g.id) ? "linear-gradient(135deg, hsl(var(--card)), hsl(var(--p)/0.03))" : "hsl(var(--card))",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.85rem",
                        position: "relative",
                        cursor: "pointer"
                      }}
                    >
                      {/* Row 1: Checkbox + Name & Phone (Left) + Status Badge (Right) */}
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <input
                            className="custom-checkbox"
                            type="checkbox"
                            checked={selectedIds.includes(g.id)}
                            onChange={() => toggleSelect(g.id)}
                            style={{ cursor: "pointer", touchAction: "manipulation", flexShrink: 0 }}
                          />
                          <div style={{ display: "flex", flexDirection: "column" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 700, fontSize: "1rem", color: "hsl(var(--fg))" }}>{g.name}</span>
                              {!inv.isPaid && g.id === testGuestId && (
                                <span style={{ background: "hsl(145 60% 50% / 0.15)", color: "hsl(145 60% 45%)", fontSize: "0.68rem", padding: "0.15rem 0.5rem", borderRadius: "999px", fontWeight: 700 }}>Teste de Fluxo</span>
                              )}
                            </div>
                            {g.phone && (
                              <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginTop: "0.15rem" }}>{g.phone}</span>
                            )}
                          </div>
                        </div>

                        {(() => {
                          const config = getStatusConfig(g.status);
                          return (
                            <button
                              onClick={() => handleToggleStatus(g.id)}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.4rem",
                                padding: "0.35rem 0.75rem",
                                borderRadius: "999px",
                                border: config.border,
                                cursor: "pointer",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                background: config.bg,
                                color: config.color,
                                flexShrink: 0
                              }}
                            >
                              <span
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: "50%",
                                  background: config.color
                                }}
                              />
                              {config.label}
                            </button>
                          );
                        })()}
                      </div>

                      {/* Row 2: Table Select & Count Badge (Left) + Action Buttons (Right) */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", borderTop: "1px solid hsl(var(--border)/0.5)", paddingTop: "0.75rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                          <span style={{ padding: "0.25rem 0.65rem", borderRadius: "0.5rem", background: "hsl(var(--card2))", fontSize: "0.75rem", fontWeight: 700, border: "1px solid hsl(var(--border))" }}>
                            {g.count} {g.count === 1 ? "pax" : "paxs"}
                          </span>
                          <span style={{ 
                            padding: "0.25rem 0.65rem", 
                            borderRadius: "0.5rem", 
                            background: g.openedCount ? "hsl(var(--p)/0.1)" : "hsl(var(--card2))", 
                            color: g.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2))",
                            fontSize: "0.75rem", 
                            fontWeight: 700, 
                            border: "1px solid " + (g.openedCount ? "hsl(var(--p)/0.2)" : "hsl(var(--border))"),
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.25rem"
                          }} title={`${g.openedCount ?? 0} visualizações`}>
                            <Eye size={12} /> {g.openedCount ?? 0}
                          </span>

                          <select
                            className="input"
                            style={{
                              padding: "0.25rem 0.5rem",
                              height: "auto",
                              width: "auto",
                              fontSize: "0.75rem",
                              borderRadius: "0.5rem",
                              background: "hsl(var(--bg2))",
                              border: "1px solid hsl(var(--border))",
                              color: "hsl(var(--fg))",
                              fontWeight: 500
                            }}
                            value={g.tableId || ""}
                            onChange={async (e) => {
                              const updated = await saveGuest({ ...g, tableId: e.target.value || undefined });
                              if (updated) {
                                setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
                              }
                            }}
                          >
                            <option value="">Sem Mesa</option>
                            {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>

                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button
                            className="btn btn-ghost"
                            disabled={!inv.isPaid && g.id !== testGuestId}
                            style={{
                              padding: "0.4rem",
                              background: copiedId === g.id ? "hsl(145 60% 50% / 0.1)" : "hsl(var(--bg2))",
                              color: copiedId === g.id ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "0.5rem",
                              display: "flex",
                              alignItems: "center",
                              opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                              cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                            }}
                            onClick={() => {
                              const bride = inv?.brideName || "";
                              const groom = inv?.groomName || "";
                              const path = generateSlugPath(bride, groom, g.name, g.id);
                              const url = `${window.location.origin}${path}`;
                              navigator.clipboard.writeText(url);
                              setCopiedId(g.id);
                              setTimeout(() => setCopiedId(null), 2000);
                              success("Link copiado!");
                            }}
                            title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "Copiar Link"}
                          >
                            {copiedId === g.id ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                          <button
                            className="btn btn-ghost"
                            disabled={!inv.isPaid && g.id !== testGuestId}
                            style={{
                              padding: "0.4rem",
                              background: "hsl(145 60% 50% / 0.08)",
                              color: "hsl(145 60% 45%)",
                              border: "1px solid hsl(145 60% 50% / 0.2)",
                              borderRadius: "0.5rem",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                              cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                            }}
                            onClick={() => handleWhatsAppShare(g)}
                            title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "WhatsApp"}
                          >
                            <WhatsAppIcon size={13} />
                          </button>


                          {!inv.isPaid && g.id !== testGuestId ? (
                            <button
                              className="btn btn-ghost"
                              disabled
                              style={{
                                padding: "0.4rem",
                                background: "hsl(var(--bg2))",
                                color: "hsl(var(--fg2))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "0.5rem",
                                display: "flex",
                                alignItems: "center",
                                opacity: 0.5,
                                cursor: "not-allowed"
                              }}
                              title="Ativação necessária"
                            >
                              <ExternalLink size={13} />
                            </button>
                          ) : (
                            <a
                              href={`${generateSlugPath(inv?.brideName || "", inv?.groomName || "", g.name, g.id)}`}
                              target="_blank"
                              className="btn btn-ghost"
                              style={{
                                padding: "0.4rem",
                                background: "hsl(var(--bg2))",
                                color: "hsl(var(--fg2))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "0.5rem",
                                display: "flex",
                                alignItems: "center"
                              }}
                              title="Ver Convite"
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}

                          <button
                            className="btn btn-ghost"
                            style={{
                              color: "hsl(var(--error))",
                              padding: "0.4rem",
                              background: "hsl(var(--error)/0.05)",
                              border: "1px solid hsl(var(--error)/0.1)",
                              borderRadius: "0.5rem",
                              display: "flex",
                              alignItems: "center"
                            }}
                            onClick={() => handleDeleteGuest(g.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bulk Actions Floating Bar */}
                {selectedIds.length > 0 && (
                  <div style={{ position: "fixed", bottom: "2rem", left: "50%", transform: "translateX(-50%)", zIndex: 100, width: "100%", maxWidth: 650, padding: "0 1rem" }}>
                    <div className="glass bulk-bar-container" style={{ padding: "0.75rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1.5rem", boxShadow: "0 25px 60px rgba(0,0,0,0.3)", border: `2px solid hsl(var(--p))`, borderRadius: "1.5rem" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                        {selectedIds.length} convidados selecionados
                      </div>
                      <div className="bulk-bar-actions" style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                        <button className="btn btn-ghost" style={{ fontSize: "0.85rem", background: "hsl(145 60% 50% / 0.1)", color: "hsl(145 60% 50%)", padding: "0.5rem 1rem" }} onClick={() => handleBulkStatus('CONFIRMED')}>
                          <Check size={16} /> <span className="bulk-btn-text">Confirmar</span>
                        </button>
                        <button className="btn btn-ghost" style={{ fontSize: "0.85rem", background: "hsl(var(--p) / 0.1)", color: "hsl(var(--p))", padding: "0.5rem 1rem" }} onClick={() => handleBulkStatus('PENDING')}>
                          <Calendar size={16} /> <span className="bulk-btn-text">Pendente</span>
                        </button>
                        <div style={{ width: 1, height: 24, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
                        <button className="btn btn-ghost" style={{ fontSize: "0.85rem", color: "hsl(var(--error))", padding: "0.5rem" }} onClick={handleBulkDelete} title="Eliminar selecionados">
                          <Trash2 size={16} />
                        </button>
                        <button className="btn btn-ghost" style={{ padding: "0.5rem" }} onClick={() => setSelectedIds([])} title="Limpar seleção">
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* TABLES TAB */}
        {activeTab === "tables" && (
          <div className="anim-up">
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "2rem" }}>
              <button className="btn btn-primary" style={{ color: "white" }} onClick={() => setShowTableForm(true)}>
                <Plus size={18} /> Criar Nova Mesa
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
              {tables.map(t => {
                const seated = guests.filter(g => g.tableId === t.id).reduce((a, g) => a + g.count, 0);
                const tableGuests = guests.filter(g => g.tableId === t.id);
                const isExpanded = expandedTables.includes(t.id);
                return (
                  <div key={t.id} className="glass hover-scale" style={{ padding: "1.5rem", cursor: "pointer" }} onClick={() => toggleTableExpand(t.id)}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
                      <div>
                        <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>{t.name}</h3>
                        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem" }}>Capacidade: {t.capacity} lugares</p>
                      </div>
                      <button className="btn btn-ghost" style={{ color: "hsl(var(--error))", padding: "0.5rem" }} onClick={(e) => { e.stopPropagation(); handleDeleteTable(t.id); }}>
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div style={{ marginBottom: "1.5rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.5rem" }}>
                        <span style={{ fontWeight: 600 }}>Ocupação</span>
                        <span>{seated} / {t.capacity}</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: "hsl(var(--card2))", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, (seated / t.capacity) * 100)}%`, background: seated > t.capacity ? "hsl(var(--error))" : "hsl(var(--p))" }} />
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem", color: "hsl(var(--p))", fontWeight: 600, borderTop: "1px dashed hsl(var(--border))", paddingTop: "0.75rem", marginBottom: isExpanded ? "1rem" : 0 }}>
                      <span>Convidados ocupando ({tableGuests.length})</span>
                      <ChevronRight size={16} style={{ transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }} />
                    </div>

                    {isExpanded && (
                      <div className="anim-up" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        {tableGuests.map(g => (
                          <div key={g.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", padding: "0.4rem 0.75rem", background: "hsl(var(--card2)/0.5)", borderRadius: "0.5rem" }}>
                            <span>{g.name}</span>
                            <span style={{ fontWeight: 700 }}>{g.count}</span>
                          </div>
                        ))}
                        {tableGuests.length === 0 && <p style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", textAlign: "center", padding: "1rem" }}>Nenhum convidado nesta mesa.</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BROADCAST TAB */}
        {activeTab === "broadcast" && (
          <div className="anim-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
            {/* Category Filter — Horizontal scrollable pill row */}
            {(() => {
              const notSentCount = guests.filter(g => g.status === "PENDING" && !sharedGuestIds.includes(g.id)).length;
              const nudgeCount = guests.filter(g => g.status === "PENDING" && sharedGuestIds.includes(g.id)).length;
              const confirmedCount = guests.filter(g => g.status === "CONFIRMED").length;
              const allCount = guests.length;
              const totalPending = guests.filter(g => g.status === "PENDING").length;
              const sentPendingCount = totalPending - notSentCount;
              const sentAllCount = sharedGuestIds.filter(sid => guests.some(g => g.id === sid)).length;

              const cats = [
                { id: "NOT_SENT", label: "Não Enviados", icon: "📩", count: notSentCount, color: "hsl(var(--p))", colorRaw: "hsl(346 87% 62%)" },
                { id: "NUDGE",    label: "Lembretes",   icon: "⏰", count: nudgeCount,    color: "hsl(45 90% 50%)",  colorRaw: "hsl(45 90% 50%)" },
                { id: "CONFIRMED",label: "Confirmados", icon: "🎉", count: confirmedCount,color: "hsl(145 60% 50%)",colorRaw: "hsl(145 60% 50%)" },
                { id: "ALL",      label: "Todos",       icon: "📋", count: allCount,       color: "hsl(200 85% 50%)",colorRaw: "hsl(200 85% 50%)" },
              ];

              const progressMap: Record<string, { pct: number; label: string }> = {
                NOT_SENT:  { pct: totalPending > 0 ? Math.round((sentPendingCount / totalPending) * 100) : (allCount > 0 ? 100 : 0), label: `${sentPendingCount}/${totalPending} contactados` },
                NUDGE:     { pct: totalPending > 0 ? Math.round((nudgeCount / totalPending) * 100) : 0,                              label: `${nudgeCount}/${totalPending} aguardam` },
                CONFIRMED: { pct: allCount > 0 ? Math.round((confirmedCount / allCount) * 100) : 0,                                  label: `${confirmedCount}/${allCount} confirmados` },
                ALL:       { pct: allCount > 0 ? Math.round((sentAllCount / allCount) * 100) : 0,                                    label: `${sentAllCount}/${allCount} contactados` },
              };

              return (
                <div style={{ display: "flex", gap: "0.65rem", overflowX: "auto", paddingBottom: "0.25rem" }} className="no-scrollbar">
                  {cats.map(cat => {
                    const isActive = broadcastFilter === cat.id;
                    const prog = progressMap[cat.id];
                    const isDone = cat.count === 0 && allCount > 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleBroadcastFilterChange(cat.id as any)}
                        style={{
                          flexShrink: 0,
                          display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "0.35rem",
                          padding: "0.85rem 1.1rem",
                          minWidth: 148,
                          background: isActive ? cat.color : "hsl(var(--card))",
                          border: `1.5px solid ${isActive ? "transparent" : "hsl(var(--border))"}`,
                          borderRadius: "1.1rem",
                          cursor: "pointer",
                          transition: "all 0.22s cubic-bezier(0.4,0,0.2,1)",
                          boxShadow: isActive ? `0 8px 24px ${cat.colorRaw}30` : "none",
                          color: isActive ? "white" : "hsl(var(--fg))",
                          textAlign: "left",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                          <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                            {cat.icon} {cat.label}
                          </span>
                          <span style={{
                            fontSize: "1.2rem", fontWeight: 900, lineHeight: 1,
                            opacity: isActive ? 1 : isDone ? 0.5 : 1,
                          }}>
                            {isDone ? "✅" : cat.count}
                          </span>
                        </div>
                        {/* Mini progress bar */}
                        <div style={{ width: "100%", height: 3, background: isActive ? "rgba(255,255,255,0.3)" : "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
                          <div style={{
                            height: "100%", width: `${prog.pct}%`,
                            background: isActive ? "white" : cat.color,
                            borderRadius: 999, transition: "width 0.5s ease"
                          }} />
                        </div>
                        <span style={{ fontSize: "0.6rem", opacity: isActive ? 0.85 : 0.55, fontWeight: 500 }}>
                          {prog.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            {/* Search Input and Export for Broadcast Queue */}
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "stretch", width: "100%" }}>
              <div className="input-wrap guests-search-container" style={{ flex: 1, minWidth: "260px", position: "relative" }}>
                <Search className="input-icon" size={17} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2)/0.5)", pointerEvents: "none" }} />
                <input 
                  type="text" 
                  placeholder="Procurar convidados na fila de trabalho..." 
                  className="input" 
                  value={broadcastSearchTerm} 
                  onChange={e => {
                    setBroadcastSearchTerm(e.target.value);
                    setQueueIndex(0);
                  }} 
                  style={{ width: "100%", boxSizing: "border-box", paddingLeft: "2.75rem" }}
                />
              </div>
              <button
                type="button"
                onClick={handleExportMassSendingCSV}
                disabled={activeQueue.length === 0}
                className="btn btn-ghost"
                style={{
                  padding: "0.85rem 1.25rem",
                  borderRadius: "14px",
                  border: "1px solid hsl(var(--border))",
                  fontSize: "0.88rem",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  background: "hsl(var(--card))",
                  color: "hsl(var(--fg))",
                  cursor: activeQueue.length === 0 ? "not-allowed" : "pointer",
                  opacity: activeQueue.length === 0 ? 0.5 : 1,
                  height: "100%"
                }}
                title="Descarregar lista em formato CSV para envio em massa"
              >
                <Download size={16} /> Exportar Fila (CSV)
              </button>
            </div>

            {/* Template Editor — Trigger Button */}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setShowTemplateDrawer(true)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "0.5rem",
                  padding: "0.65rem 1.25rem",
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "999px",
                  fontSize: "0.85rem", fontWeight: 700,
                  color: "hsl(var(--p))",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}
              >
                <MessageSquare size={15} /> Editar Modelo de Mensagem
              </button>
            </div>

            {/* Template Drawer Overlay */}
            {showTemplateDrawer && (
              <div
                style={{
                  position: "fixed", inset: 0, zIndex: 300,
                  background: "rgba(0,0,0,0.55)",
                  backdropFilter: "blur(6px)",
                  WebkitBackdropFilter: "blur(6px)",
                  display: "flex", alignItems: "flex-end", justifyContent: "center",
                }}
                onClick={e => { if (e.target === e.currentTarget) setShowTemplateDrawer(false); }}
              >
                <div
                  style={{
                    width: "100%", maxWidth: 720,
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "2rem 2rem 0 0",
                    padding: "2rem",
                    maxHeight: "90vh",
                    overflowY: "auto",
                    display: "flex", flexDirection: "column", gap: "1.5rem",
                    boxShadow: "0 -20px 60px rgba(0,0,0,0.3)",
                    animation: "drawerSlideUp 0.3s cubic-bezier(0.4,0,0.2,1) both",
                  }}
                >
                  {/* Drawer Handle */}
                  <div style={{ width: 40, height: 4, background: "hsl(var(--border))", borderRadius: 999, alignSelf: "center", marginTop: "-0.5rem" }} />

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <MessageSquare size={18} style={{ color: "hsl(var(--p))" }} />
                      <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1rem" }}>Modelo de Mensagem Ativo</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTemplateDrawer(false)}
                      style={{
                        background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))",
                        borderRadius: "50%", width: "2.25rem", height: "2.25rem",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        color: "hsl(var(--fg2))",
                      }}
                    >
                      ✕
                    </button>
                  </div>

                  {/* AI Recommender */}
                  {(() => {
                    const activeRecs = RECOMMENDATIONS_BY_TYPE[broadcastFilter] || RECOMMENDATIONS_BY_TYPE.NOT_SENT;
                    const catObj = activeRecs.find(c => c.id === wizardCategory) || activeRecs[0];
                    const currentTemplate = catObj.templates[wizardTemplateIndex] || catObj.templates[0];
                    const previewGuestName = currentGuest?.name || "Maria Silva";
                    const previewGuestPath = currentGuest
                      ? generateSlugPath(inv?.brideName || "", inv?.groomName || "", currentGuest.name, currentGuest.id)
                      : null;
                    const previewGuestLink = previewGuestPath
                      ? `${typeof window !== "undefined" ? window.location.origin : "vitanatoo.rsvp"}${previewGuestPath}`
                      : "vitanatoo.rsvp/convite/exemplo";
                    const previewText = currentTemplate
                      .replace(/\{\{nome\}\}/g, previewGuestName)
                      .replace(/\{\{link\}\}/g, previewGuestLink);

                    return (
                      <div style={{
                        background: "hsl(var(--bg2))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "1.25rem",
                        padding: "1.25rem",
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                          <span style={{ fontSize: "0.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem", color: "hsl(var(--p))" }}>
                            <span>🪄</span> Assistente Inteligente
                          </span>
                          <span style={{ background: "linear-gradient(135deg, hsl(145 60% 50% / 0.15) 0%, hsl(145 60% 50% / 0.05) 100%)", color: "hsl(145 60% 50%)", fontSize: "0.68rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "2rem", border: "1px solid hsl(145 60% 50% / 0.2)" }}>
                            Recomendado
                          </span>
                        </div>
                        {/* Tone Pills */}
                        <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto", paddingBottom: "0.5rem", marginBottom: "1rem" }} className="no-scrollbar">
                          {activeRecs.map(cat => {
                            const isSel = catObj.id === cat.id;
                            return (
                              <button key={cat.id} type="button" onClick={() => { setWizardCategory(cat.id); setWizardTemplateIndex(0); }}
                                style={{ background: isSel ? "hsl(var(--fg))" : "hsl(var(--card))", color: isSel ? "hsl(var(--bg))" : "hsl(var(--fg))", border: "1px solid " + (isSel ? "hsl(var(--fg))" : "hsl(var(--border))"), borderRadius: "2rem", padding: "0.4rem 0.8rem", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.3rem", whiteSpace: "nowrap", transition: "all 0.2s" }}>
                                <span>{cat.icon}</span><span>{cat.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        {/* WA Bubble preview */}
                        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1rem", padding: "1rem", marginBottom: "0.75rem" }}>
                          <div style={{ fontSize: "0.65rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>Pré-visualização WhatsApp</div>
                          <div style={{ background: "hsl(var(--border)/0.2)", alignSelf: "flex-start", maxWidth: "90%", padding: "0.75rem 1rem", borderRadius: "0.75rem 0.75rem 0.75rem 0", fontSize: "0.8rem", lineHeight: 1.4, color: "hsl(var(--fg))", border: "1px solid hsl(var(--border)/0.5)" }}>
                            {previewText.split("\n").map((line, idx) => {
                              const parts = line.split(/\*(.*?)\*/g);
                              return <div key={idx}>{parts.map((part, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx}>{part}</strong> : part)}</div>;
                            })}
                          </div>
                        </div>
                        {/* Controls */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                          <div style={{ display: "flex", gap: "0.3rem" }}>
                            {catObj.templates.map((_, idx) => (
                              <button key={idx} type="button" onClick={() => setWizardTemplateIndex(idx)}
                                style={{ border: "none", background: wizardTemplateIndex === idx ? "hsl(var(--p))" : "hsl(var(--border))", width: "2rem", height: "0.4rem", borderRadius: "1rem", cursor: "pointer", padding: 0, transition: "all 0.2s" }} />
                            ))}
                          </div>
                          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                            {catObj.templates.length > 1 && (
                              <button type="button" onClick={() => setWizardTemplateIndex(prev => (prev + 1) % catObj.templates.length)}
                                style={{ background: "transparent", border: "none", color: "hsl(var(--fg))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                🔄 Outra
                              </button>
                            )}
                            <button type="button"
                              onClick={() => {
                                if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") handleSaveTemplate(currentTemplate);
                                else if (broadcastFilter === "NUDGE") handleSaveNudgeTemplate(currentTemplate);
                                else handleSaveInfoTemplate(currentTemplate);
                                success("Modelo aplicado!");
                              }}
                              style={{ background: "#25D366", color: "#fff", border: "none", borderRadius: "0.5rem", padding: "0.4rem 0.8rem", fontSize: "0.72rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.3rem", boxShadow: "0 2px 8px rgba(37,211,102,0.2)", transition: "all 0.2s" }}>
                              🪄 Usar Este
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Manual editor */}
                  <div className="field" style={{ margin: 0 }}>
                    <label className="label">
                      {broadcastFilter === "NOT_SENT" ? "Texto do Convite Inicial" :
                       broadcastFilter === "NUDGE" ? "Texto do Lembrete de Presença" :
                       broadcastFilter === "CONFIRMED" ? "Texto da Mensagem de Informação" :
                       "Texto do Convite Inicial"}
                    </label>
                    <textarea
                      className="input"
                      rows={4}
                      style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
                      value={broadcastFilter === "NOT_SENT" ? waTemplate : broadcastFilter === "NUDGE" ? nudgeTemplate : broadcastFilter === "CONFIRMED" ? infoTemplate : waTemplate}
                      onChange={e => {
                        const val = e.target.value;
                        if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") handleSaveTemplate(val);
                        else if (broadcastFilter === "NUDGE") handleSaveNudgeTemplate(val);
                        else handleSaveInfoTemplate(val);
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
                    {[{ label: "+ Nome", suffix: " {{nome}}" }, { label: "+ Link", suffix: " {{link}}" }].map(({ label, suffix }) => (
                      <button key={suffix} type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
                        onClick={() => {
                          const val = (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") ? waTemplate : broadcastFilter === "NUDGE" ? nudgeTemplate : infoTemplate;
                          if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") handleSaveTemplate(val + suffix);
                          else if (broadcastFilter === "NUDGE") handleSaveNudgeTemplate(val + suffix);
                          else handleSaveInfoTemplate(val + suffix);
                        }}>{label}</button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTemplateDrawer(false)}
                    className="btn btn-primary"
                    style={{ color: "white", width: "100%", marginTop: "0.5rem" }}
                  >
                    ✓ Confirmar e Fechar
                  </button>
                </div>
              </div>
            )}

            {/* Old template section placeholder removed — drawer handles it */}
              <div className="broadcast-editor-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => setShowNudgeEditor(!showNudgeEditor)}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <MessageSquare size={18} style={{ color: "hsl(var(--p))" }} />
                  <h4 style={{ margin: 0, fontWeight: 700, fontSize: "0.95rem" }}>Modelo de Mensagem Ativo</h4>
                </div>
                <span style={{ fontSize: "0.75rem", color: "hsl(var(--p))", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {showNudgeEditor ? "Ocultar Editor" : "Editar Modelo"}
                </span>
              </div>

              {showNudgeEditor ? (
                <div style={{ marginTop: "1rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {/* If it's NOT_SENT (initial invite), show the AI recommender first! */}
                  {(() => {
                    const activeRecs = RECOMMENDATIONS_BY_TYPE[broadcastFilter] || RECOMMENDATIONS_BY_TYPE.NOT_SENT;
                    const catObj = activeRecs.find(c => c.id === wizardCategory) || activeRecs[0];
                    const currentTemplate = catObj.templates[wizardTemplateIndex] || catObj.templates[0];
                    
                    // Use real current guest data for live preview; fall back to mock values
                    const previewGuestName = currentGuest?.name || "Maria Silva";
                    const previewGuestPath = currentGuest
                      ? generateSlugPath(inv?.brideName || "", inv?.groomName || "", currentGuest.name, currentGuest.id)
                      : null;
                    const previewGuestLink = previewGuestPath
                      ? `${typeof window !== "undefined" ? window.location.origin : "vitanatoo.rsvp"}${previewGuestPath}`
                      : "vitanatoo.rsvp/convite/exemplo";
                    const previewText = currentTemplate
                      .replace(/\{\{nome\}\}/g, previewGuestName)
                      .replace(/\{\{link\}\}/g, previewGuestLink);

                    return (
                      <div style={{
                        background: "hsl(var(--bg2))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "1rem",
                        padding: "1.25rem",
                        position: "relative",
                        overflow: "hidden",
                        boxSizing: "border-box"
                      }}>
                        {/* Title & Badge */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                          <span style={{ fontSize: "0.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem", color: "hsl(var(--p))" }}>
                            <span>🪄</span> Assistente de Mensagens Inteligentes
                          </span>
                          <span style={{
                            background: "linear-gradient(135deg, hsl(145 60% 50% / 0.15) 0%, hsl(145 60% 50% / 0.05) 100%)",
                            color: "hsl(145 60% 50%)",
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            padding: "0.15rem 0.5rem",
                            borderRadius: "2rem",
                            border: "1px solid hsl(145 60% 50% / 0.2)"
                          }}>
                            Recomendado
                          </span>
                        </div>

                        <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", margin: "0 0 1rem 0", lineHeight: 1.4 }}>
                          Escolha um tom abaixo para visualizar diferentes sugestões pré-configuradas para os seus convidados.
                        </p>

                        {/* Tone Selector Pills */}
                        <div style={{
                          display: "flex",
                          gap: "0.5rem",
                          overflowX: "auto",
                          paddingBottom: "0.5rem",
                          marginBottom: "1rem",
                        }} className="no-scrollbar">
                          {activeRecs.map(cat => {
                            const isSelected = catObj.id === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setWizardCategory(cat.id);
                                  setWizardTemplateIndex(0);
                                }}
                                style={{
                                  background: isSelected ? "hsl(var(--fg))" : "hsl(var(--card))",
                                  color: isSelected ? "hsl(var(--bg))" : "hsl(var(--fg))",
                                  border: "1px solid " + (isSelected ? "hsl(var(--fg))" : "hsl(var(--border))"),
                                  borderRadius: "2rem",
                                  padding: "0.4rem 0.8rem",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.3rem",
                                  whiteSpace: "nowrap",
                                  transition: "all 0.2s ease"
                                }}
                              >
                                <span>{cat.icon}</span>
                                <span>{cat.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                          
                          {/* Tone Description */}
                          <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontStyle: "italic" }}>
                            {catObj.description}
                          </div>

                          {/* WhatsApp Chat-like Bubble Preview */}
                          <div style={{
                            background: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "1rem",
                            padding: "1rem",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem"
                          }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid hsl(var(--border))", paddingBottom: "0.4rem" }}>
                              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                                Visualização do WhatsApp
                              </span>
                              <span style={{ fontSize: "0.68rem", color: "#25D366", fontWeight: 600 }}>
                                ● Envio de Teste
                              </span>
                            </div>
                            
                            {/* Simulated Chat Bubble */}
                            <div style={{
                              background: "hsl(var(--border) / 0.2)",
                              alignSelf: "flex-start",
                              maxWidth: "90%",
                              padding: "0.75rem 1rem",
                              borderRadius: "0.75rem 0.75rem 0.75rem 0",
                              fontSize: "0.8rem",
                              lineHeight: "1.4",
                              color: "hsl(var(--fg))",
                              border: "1px solid hsl(var(--border) / 0.5)",
                              position: "relative"
                            }}>
                              <div style={{ whiteSpace: "pre-line" }}>
                                {/* Format WhatsApp style wildcards: *bold* -> <strong>bold</strong> */}
                                {previewText.split("\n").map((line, idx) => {
                                  const parts = line.split(/\*(.*?)\*/g);
                                  return (
                                    <div key={idx}>
                                      {parts.map((part, pIdx) => {
                                        if (pIdx % 2 === 1) {
                                          return <strong key={pIdx} style={{ fontWeight: 800 }}>{part}</strong>;
                                        }
                                        return part;
                                      })}
                                    </div>
                                  );
                                })}
                              </div>
                              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.2rem", marginTop: "0.25rem" }}>
                                <span style={{ fontSize: "0.65rem", color: "hsl(var(--fg2))" }}>12:00</span>
                                <svg viewBox="0 0 16 15" width="13" height="12" fill="none" style={{ display: "inline-block" }}>
                                  <path d="M15 3L8.5 9.5L5.5 6.5M11.5 3L8.5 6M2 7.5L5 10.5" stroke="#4FC3F7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </div>
                            </div>
                          </div>

                          {/* Variation Selector (Footer of Wizard) */}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.25rem" }}>
                            <div style={{ display: "flex", gap: "0.3rem" }}>
                              {catObj.templates.map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setWizardTemplateIndex(idx)}
                                  style={{
                                    border: "none",
                                    background: wizardTemplateIndex === idx ? "hsl(var(--p))" : "hsl(var(--border))",
                                    width: "2rem",
                                    height: "0.4rem",
                                    borderRadius: "1rem",
                                    cursor: "pointer",
                                    padding: 0,
                                    transition: "all 0.2s"
                                  }}
                                  title={`Sugestão ${idx + 1}`}
                                />
                              ))}
                            </div>

                            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                              {catObj.templates.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setWizardTemplateIndex((prev) => (prev + 1) % catObj.templates.length)}
                                  style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "hsl(var(--fg))",
                                    fontSize: "0.72rem",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.25rem"
                                  }}
                                >
                                  🔄 Outra Sugestão
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") {
                                    handleSaveTemplate(currentTemplate);
                                  } else if (broadcastFilter === "NUDGE") {
                                    handleSaveNudgeTemplate(currentTemplate);
                                  } else {
                                    handleSaveInfoTemplate(currentTemplate);
                                  }
                                  success("Mensagem sugerida aplicada com sucesso!");
                                }}
                                style={{
                                  background: "#25D366",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "0.5rem",
                                  padding: "0.4rem 0.8rem",
                                  fontSize: "0.72rem",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.3rem",
                                  boxShadow: "0 2px 8px rgba(37, 211, 102, 0.2)",
                                  transition: "all 0.2s"
                                }}
                              >
                                <span>🪄</span> Usar Este Modelo
                              </button>
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })()}

                  <div className="field" style={{ margin: 0 }}>
                    <label className="label" style={{ fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.4rem", display: "block" }}>
                      {broadcastFilter === "NOT_SENT" ? "Texto do Convite Inicial" : 
                       broadcastFilter === "NUDGE" ? "Texto do Lembrete de Presença" : 
                       broadcastFilter === "CONFIRMED" ? "Texto da Mensagem de Informação" :
                       "Texto do Convite Inicial (Modelo Principal)"}
                    </label>
                    <textarea 
                      className="input" 
                      rows={4}
                      style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
                      value={
                        broadcastFilter === "NOT_SENT" ? waTemplate : 
                        broadcastFilter === "NUDGE" ? nudgeTemplate : 
                        broadcastFilter === "CONFIRMED" ? infoTemplate :
                        waTemplate
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") {
                          handleSaveTemplate(val);
                        } else if (broadcastFilter === "NUDGE") {
                          handleSaveNudgeTemplate(val);
                        } else {
                          handleSaveInfoTemplate(val);
                        }
                      }}
                    />
                  </div>
                  {/* Character count */}
                  {(() => {
                    const activeText = broadcastFilter === "NOT_SENT" ? waTemplate : broadcastFilter === "NUDGE" ? nudgeTemplate : broadcastFilter === "CONFIRMED" ? infoTemplate : waTemplate;
                    return (
                      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: "-0.5rem" }}>
                        <span style={{ fontSize: "0.7rem", color: "hsl(var(--fg2)/0.7)" }}>
                          {activeText.length} caracteres
                        </span>
                      </div>
                    );
                  })()}
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir no texto:</span>
                    <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }} 
                      onClick={() => {
                        const val = (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") ? waTemplate : broadcastFilter === "NUDGE" ? nudgeTemplate : infoTemplate;
                        const suffix = " {{nome}}";
                        if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") handleSaveTemplate(val + suffix);
                        else if (broadcastFilter === "NUDGE") handleSaveNudgeTemplate(val + suffix);
                        else handleSaveInfoTemplate(val + suffix);
                      }}
                    >+ Nome do Convidado</button>
                    <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
                      onClick={() => {
                        const val = (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") ? waTemplate : broadcastFilter === "NUDGE" ? nudgeTemplate : infoTemplate;
                        const suffix = " {{link}}";
                        if (broadcastFilter === "NOT_SENT" || broadcastFilter === "ALL") handleSaveTemplate(val + suffix);
                        else if (broadcastFilter === "NUDGE") handleSaveNudgeTemplate(val + suffix);
                        else handleSaveInfoTemplate(val + suffix);
                      }}
                    >+ Link do Convite</button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: "1rem", padding: "1rem", background: "hsl(var(--bg2))", borderRadius: "1rem", border: "1px solid hsl(var(--border)/0.5)", fontSize: "0.85rem", color: "hsl(var(--fg2))", fontStyle: "italic", whiteSpace: "pre-wrap", wordBreak: "break-word", overflowWrap: "break-word" }}>
                  {broadcastFilter === "NOT_SENT" ? waTemplate : broadcastFilter === "NUDGE" ? nudgeTemplate : broadcastFilter === "CONFIRMED" ? infoTemplate : waTemplate}
                </div>
              )}
            </div>

            {/* Active Queue Card Engine */}
            {activeQueue.length === 0 ? (
              <div className="glass" style={{ padding: "3rem 2rem", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                {broadcastSearchTerm ? (
                  <>
                    <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(var(--fg2)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--fg2))" }}>
                      <Search size={28} />
                    </div>
                    <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700 }}>Sem resultados</h3>
                    <p style={{ color: "hsl(var(--fg2))", maxWidth: "420px", fontSize: "0.88rem", lineHeight: 1.6, margin: "0 auto" }}>
                      Nenhum convidado encontrado na fila com "{broadcastSearchTerm}".
                    </p>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: "3.5rem", lineHeight: 1 }}>🎊</div>
                    <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 700 }}>Fila Concluída! 🎉</h3>
                    <p style={{ color: "hsl(var(--fg2))", maxWidth: "420px", fontSize: "0.9rem", lineHeight: 1.65, margin: "0 auto" }}>
                      {broadcastFilter === "NOT_SENT" && "Todos os convidados pendentes receberam o convite inicial. Excelente trabalho!"}
                      {broadcastFilter === "NUDGE" && "Todos os convidados foram cobrados. Aguarde pelas confirmações! 🕊️"}
                      {broadcastFilter === "CONFIRMED" && "Sem convidados confirmados para contactar, ou já enviou para todos."}
                      {broadcastFilter === "ALL" && "Sem convidados na lista, ou já contactou todos."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("logs")}
                      className="btn btn-ghost"
                      style={{ marginTop: "0.5rem", fontSize: "0.85rem", padding: "0.65rem 1.5rem" }}
                    >
                      <Clock size={15} /> Ver Histórico de Envios
                    </button>
                  </>
                )}
              </div>
            ) : (
              (() => {
                const current = currentGuest;
                if (!current) return null;

                const bride = inv?.brideName || "";
                const groom = inv?.groomName || "";
                const path = generateSlugPath(bride, groom, current.name, current.id);
                const url = `${window.location.origin}${path}`;
                let finalMsg = waTemplate;
                if (broadcastFilter === "NUDGE") {
                  finalMsg = nudgeTemplate;
                } else if (broadcastFilter === "CONFIRMED") {
                  finalMsg = infoTemplate;
                } else if (broadcastFilter === "ALL") {
                  const isSent = sharedGuestIds.includes(current.id);
                  if (current.status === "CONFIRMED") {
                    finalMsg = infoTemplate;
                  } else if (isSent) {
                    finalMsg = nudgeTemplate;
                  } else {
                    finalMsg = waTemplate;
                  }
                }
                finalMsg = finalMsg.replace(/\{\{nome\}\}/g, current.name).replace(/\{\{link\}\}/g, url);

                return (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.5rem" }}>
                    <div 
                      className="glass queue-card" 
                      style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.5rem", position: "relative", overflow: "hidden" }}
                      onTouchStart={handleTouchStart}
                      onTouchEnd={handleTouchEnd}
                    >
                      {/* Sent overlay */}
                      {sentOverlayGuestId === current.id && (
                        <div style={{
                          position: "absolute", inset: 0, zIndex: 10,
                          background: "rgba(37,211,102,0.92)",
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                          gap: "0.75rem", borderRadius: "inherit",
                          animation: "sentOverlayIn 0.25s ease both",
                          backdropFilter: "blur(4px)",
                        }}>
                          <div style={{ fontSize: "3rem" }}>✅</div>
                          <span style={{ color: "white", fontWeight: 800, fontSize: "1.2rem", letterSpacing: "0.01em" }}>Enviado!</span>
                          <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.85rem" }}>WhatsApp aberto para {current.name}</span>
                        </div>
                      )}

                      {/* Header: label + dot-step progress */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(var(--p))" }}>
                          {broadcastFilter === "NOT_SENT" ? "📩 Novos Envios" :
                           broadcastFilter === "NUDGE" ? "⏰ Lembretes" :
                           broadcastFilter === "CONFIRMED" ? "🎉 Confirmados" : "📋 Todos"}
                        </span>
                        {/* Dot-step indicator */}
                        <div style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
                          {Array.from({ length: Math.min(activeQueue.length, 10) }).map((_, dotIdx) => {
                            const step = activeQueue.length <= 10 ? dotIdx : Math.floor(dotIdx * activeQueue.length / 10);
                            const isPast = activeQueue.length <= 10 ? dotIdx < queueIndex : step < queueIndex;
                            const isCurrent = activeQueue.length <= 10 ? dotIdx === queueIndex : (dotIdx === 9 ? queueIndex >= step : step === queueIndex);
                            return (
                              <div key={dotIdx} style={{
                                width: isCurrent ? 20 : 6, height: 6, borderRadius: 999,
                                background: isCurrent ? "hsl(var(--p))" : isPast ? "hsl(var(--p)/0.4)" : "hsl(var(--border))",
                                transition: "all 0.3s ease",
                              }} />
                            );
                          })}
                          <span style={{ fontSize: "0.68rem", color: "hsl(var(--fg2))", fontWeight: 600, marginLeft: "0.25rem" }}>
                            {queueIndex + 1}/{activeQueue.length}
                          </span>
                        </div>
                      </div>

                      {/* Thin progress bar */}
                      <div style={{ height: 4, width: "100%", background: "hsl(var(--card2))", borderRadius: 999, overflow: "hidden", marginTop: "-0.75rem" }}>
                        <div style={{ height: "100%", width: `${((queueIndex + 1) / activeQueue.length) * 100}%`, background: "linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))", transition: "width 0.35s ease" }} />
                      </div>

                      {/* Guest Details with Avatar */}
                      <div style={{ background: "hsl(var(--card2))", padding: "1.25rem", borderRadius: "1rem", border: "1px solid hsl(var(--border))" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                            {/* Guest avatar */}
                            {(() => {
                              const initials = current.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                              const hue = current.name.split("").reduce((h: number, c: string) => (h * 31 + c.charCodeAt(0)) % 360, 0);
                              return (
                                <div style={{
                                  width: 44, height: 44, borderRadius: "50%",
                                  background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 70% 60%))`,
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  color: "white", fontWeight: 800, fontSize: "1rem",
                                  flexShrink: 0,
                                  boxShadow: `0 4px 14px hsl(${hue} 65% 55% / 0.35)`,
                                }}>{initials}</div>
                              );
                            })()}
                            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }}>{current.name}</h3>
                            {/* RSVP Status Pill */}
                            {(() => {
                              const sc = getStatusConfig(current.status);
                              return (
                                <span style={{
                                  display: "inline-flex", alignItems: "center", gap: "0.3rem",
                                  padding: "0.2rem 0.6rem", borderRadius: "999px",
                                  fontSize: "0.68rem", fontWeight: 700,
                                  background: sc.bg, color: sc.color, border: sc.border,
                                  flexShrink: 0
                                }}>
                                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: sc.color }} />
                                  {sc.label}
                                </span>
                              );
                            })()}
                          </div>
                          {/* Sent/Not Sent Badge */}
                          {(() => {
                            const isSent = sharedGuestIds.includes(current.id);
                            return (
                              <span style={{
                                display: "inline-flex", alignItems: "center", gap: "0.35rem",
                                padding: "0.25rem 0.65rem", borderRadius: "999px",
                                fontSize: "0.72rem", fontWeight: 700,
                                background: isSent ? "hsl(145 60% 50% / 0.12)" : "hsl(var(--fg2)/0.06)",
                                color: isSent ? "hsl(145 60% 45%)" : "hsl(var(--fg2))",
                                border: isSent ? "1px solid hsl(145 60% 50% / 0.2)" : "1px solid hsl(var(--border))"
                              }}>
                                <span style={{ width: 6, height: 6, borderRadius: "50%", background: isSent ? "hsl(145 60% 50%)" : "hsl(var(--fg2)/0.6)" }} />
                                {isSent ? "Enviado" : "N\u00e3o Enviado"}
                              </span>
                            );
                          })()}
                        </div>
                        {/* Template in Use Chip */}
                        {(() => {
                          const isSent = sharedGuestIds.includes(current.id);
                          let templateLabel = "\ud83d\udce9 Convite Inicial";
                          let templateColor = "hsl(var(--p))";
                          let templateBg = "hsl(var(--p)/0.08)";
                          if (broadcastFilter === "NUDGE" || (broadcastFilter === "ALL" && isSent && current.status !== "CONFIRMED")) {
                            templateLabel = "\u23f0 Lembrete de Presen\u00e7a";
                            templateColor = "hsl(45 90% 38%)";
                            templateBg = "hsl(45 90% 55%/0.1)";
                          } else if (broadcastFilter === "CONFIRMED" || (broadcastFilter === "ALL" && current.status === "CONFIRMED")) {
                            templateLabel = "\ud83c\udf89 Mensagem de Confirmados";
                            templateColor = "hsl(145 60% 38%)";
                            templateBg = "hsl(145 60% 50%/0.1)";
                          }
                          return (
                            <div style={{
                              display: "inline-flex", alignItems: "center", gap: "0.35rem",
                              padding: "0.25rem 0.75rem",
                              background: templateBg,
                              border: `1px solid ${templateColor}40`,
                              borderRadius: "0.5rem",
                              fontSize: "0.7rem", fontWeight: 600, color: templateColor,
                              marginBottom: "0.5rem"
                            }}>
                              <span style={{ fontWeight: 700, opacity: 0.75 }}>Modelo:</span> {templateLabel}
                            </div>
                          );
                        })()}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.85rem", color: "hsl(var(--fg2))", alignItems: "center" }}>
                          {current.phone ? (
                            <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}><Phone size={13} /> {current.phone}</span>
                          ) : (
                            <span style={{ color: "hsl(0 80% 60%)" }}>⚠️ Sem telemóvel configurado</span>
                          )}
                          <span>👥 {current.count} {current.count === 1 ? "pessoa" : "pessoas"}</span>
                          <span style={{ display: "flex", alignItems: "center", gap: "0.25rem", color: "hsl(var(--p))", fontWeight: 600 }} title={`${current.openedCount ?? 0} visualiza\u00e7\u00f5es`}>
                            <Eye size={13} /> {current.openedCount ?? 0} {current.openedCount === 1 ? "visualiza\u00e7\u00e3o" : "visualiza\u00e7\u00f5es"}
                          </span>
                          {/* Preview Link Badge */}
                          <a
                            href={path}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-flex", alignItems: "center", gap: "0.25rem",
                              color: "hsl(var(--p))", fontWeight: 700, textDecoration: "none",
                              border: "1px solid hsl(var(--p)/0.2)",
                              background: "hsl(var(--p)/0.05)",
                              padding: "0.15rem 0.5rem", borderRadius: "0.5rem", fontSize: "0.78rem"
                            }}
                          >
                            👁️ Ver como Convidado
                          </a>
                        </div>
                      </div>

                      {/* WhatsApp phone mockup */}
                      <div className="field">
                        <label className="label">Antevisão da Mensagem</label>
                        <div style={{
                          background: "#111b21",
                          borderRadius: "1.25rem",
                          overflow: "hidden",
                          border: "1px solid #2a3942",
                          fontFamily: "var(--font)",
                            {finalMsg}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="queue-actions-row" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem", marginTop: "0.5rem" }}>
                        {/* WhatsApp button with confetti burst */}
                        <div style={{ position: "relative", flex: 1, minWidth: "200px", display: "flex", alignItems: "stretch" }}>
                          <button
                            type="button"
                            onClick={() => handleBroadcastWhatsAppShare(current)}
                            className="btn queue-action-btn"
                            style={{
                              background: "#25D366",
                              color: "white",
                              width: "100%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "0.5rem",
                              boxShadow: confettiGuestId === current.id
                                ? "0 4px 28px rgba(37, 211, 102, 0.65)"
                                : "0 4px 14px rgba(37, 211, 102, 0.3)",
                              transition: "box-shadow 0.3s ease"
                            }}
                          >
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" /><path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" /></svg>
                            Enviar pelo WhatsApp
                          </button>
                          {confettiGuestId === current.id && [
                            { tx: "-45px", ty: "-55px", c: "#FFD700", d: "0s" },
                            { tx: "45px", ty: "-55px", c: "#FF6B6B", d: "0.04s" },
                            { tx: "-60px", ty: "0px", c: "#25D366", d: "0.02s" },
                            { tx: "60px", ty: "0px", c: "#4FC3F7", d: "0.05s" },
                            { tx: "-35px", ty: "48px", c: "#A78BFA", d: "0.01s" },
                            { tx: "35px", ty: "48px", c: "#F472B6", d: "0.03s" },
                            { tx: "0px", ty: "-65px", c: "#34D399", d: "0.02s" },
                            { tx: "0px", ty: "58px", c: "#FB923C", d: "0.04s" },
                          ].map((p, i) => (
                            <span
                              key={i}
                              style={{
                                position: "absolute",
                                left: "50%", top: "50%",
                                width: 9, height: 9,
                                borderRadius: "50%",
                                background: p.c,
                                animation: `confettiBurst 0.75s ease-out ${p.d} forwards`,
                                pointerEvents: "none",
                                ["--tx" as string]: p.tx,
                                ["--ty" as string]: p.ty,
                              }}
                            />
                          ))}
                        </div>

                        {sharedGuestIds.includes(current.id) ? (
                          <button
                            type="button"
                            onClick={() => {
                              unmarkAsShared(current.id);
                              success(`${current.name} desmarcado como enviado!`);
                            }}
                            className="btn btn-ghost queue-action-btn"
                            style={{ 
                              flex: 1, 
                              minWidth: "160px", 
                              display: "inline-flex", 
                              alignItems: "center", 
                              justifyContent: "center", 
                              gap: "0.5rem",
                              color: "hsl(var(--fg2)/0.65)"
                            }}
                          >
                            <X size={16} /> Marcar como Não Enviado
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              markAsShared(current.id);
                              success(`${current.name} marcado como enviado!`);
                              startAutoAdvance();
                            }}
                            className="btn btn-ghost queue-action-btn"
                            style={{ flex: 1, minWidth: "160px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                          >
                            <Check size={16} /> Marcar como Enviado
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            cancelAutoAdvance();
                            setQueueIndex(prev => Math.min(prev + 1, activeQueue.length - 1));
                          }}
                          disabled={queueIndex >= activeQueue.length - 1}
                          className="btn btn-ghost queue-action-btn"
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem", flexShrink: 0, padding: "0.75rem 1.1rem", color: "hsl(var(--fg2))" }}
                          title="Saltar este convidado"
                        >
                          <ChevronRight size={16} /> Saltar
                        </button>
                      </div>

                      {/* Pagination + countdown */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginTop: "0.5rem" }}>
                        {autoAdvanceCountdown !== null && (
                          <div style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem",
                            padding: "0.45rem 1.25rem",
                            background: "hsl(145 60% 50% / 0.08)",
                            border: "1px solid hsl(145 60% 50% / 0.25)",
                            borderRadius: "999px",
                            fontSize: "0.82rem", fontWeight: 600, color: "hsl(145 60% 38%)"
                          }}>
                            <Check size={14} />
                            <span>Enviado! A avançar em {autoAdvanceCountdown}s...</span>
                            <button
                              type="button"
                              onClick={cancelAutoAdvance}
                              style={{
                                background: "hsl(var(--fg2)/0.1)",
                                border: "1px solid hsl(var(--fg2)/0.2)",
                                borderRadius: "999px",
                                padding: "0.15rem 0.65rem",
                                cursor: "pointer",
                                fontSize: "0.7rem", fontWeight: 700,
                                color: "hsl(var(--fg2))",
                                marginLeft: "0.15rem"
                              }}
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                        <div className="queue-pagination-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <button
                            type="button"
                            disabled={queueIndex === 0}
                            onClick={() => { cancelAutoAdvance(); setQueueIndex(prev => prev - 1); }}
                            className="btn btn-ghost queue-page-btn"
                            style={{ padding: "0.5rem 1rem", fontSize: "0.85rem", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                          >
                            Anterior
                          </button>
                          {activeQueue[queueIndex + 1] ? (
                            <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2)/0.7)", fontWeight: 500, textAlign: "center", padding: "0 0.5rem" }}>
                              Próximo: <strong style={{ color: "hsl(var(--fg))" }}>{activeQueue[queueIndex + 1].name}</strong>
                            </span>
                          ) : (
                            <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2)/0.5)", fontWeight: 500 }}>
                              Último da fila
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={queueIndex >= activeQueue.length - 1}
                            onClick={() => { cancelAutoAdvance(); setQueueIndex(prev => prev + 1); }}
                            className="btn btn-ghost queue-page-btn"
                            style={{ padding: "0.5rem 1rem", fontSize: "0.85rem", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                          >
                            Seguinte
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* LOGS TAB */}
        {activeTab === "logs" && (
          <div className="anim-up">
            {/* Logs search & filters */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
                <Search size={18} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2)/0.5)" }} />
                <input
                  type="text"
                  placeholder="Pesquisar por convidado ou mensagem..."
                  value={logsSearchTerm}
                  onChange={(e) => setLogsSearchTerm(e.target.value)}
                  style={{ width: "100%", padding: "0.85rem 1rem 0.85rem 2.8rem", border: "1px solid hsl(var(--border))", borderRadius: "14px", background: "hsl(var(--card))", color: "hsl(var(--fg))", fontSize: "0.9rem", boxSizing: "border-box" }}
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  onClick={() => setLogsChannelFilter("ALL")}
                  style={{
                    padding: "0.6rem 1.2rem",
                    borderRadius: "10px",
                    border: logsChannelFilter === "ALL" ? "none" : "1px solid hsl(var(--border))",
                    background: logsChannelFilter === "ALL" ? "hsl(var(--p))" : "transparent",
                    color: logsChannelFilter === "ALL" ? "white" : "hsl(var(--fg))",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  Todos
                </button>
                <button
                  onClick={() => setLogsChannelFilter("SMS")}
                  style={{
                    padding: "0.6rem 1.2rem",
                    borderRadius: "10px",
                    border: logsChannelFilter === "SMS" ? "none" : "1px solid hsl(var(--border))",
                    background: logsChannelFilter === "SMS" ? "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2, var(--s))))" : "transparent",
                    color: logsChannelFilter === "SMS" ? "white" : "hsl(var(--fg))",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  SMS
                </button>
                <button
                  onClick={() => setLogsChannelFilter("WHATSAPP")}
                  style={{
                    padding: "0.6rem 1.2rem",
                    borderRadius: "10px",
                    border: logsChannelFilter === "WHATSAPP" ? "none" : "1px solid hsl(var(--border))",
                    background: logsChannelFilter === "WHATSAPP" ? "#25D366" : "transparent",
                    color: logsChannelFilter === "WHATSAPP" ? "white" : "hsl(var(--fg))",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  WhatsApp
                </button>
              </div>
            </div>

            {loadingLogs ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
                <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={36} />
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontWeight: 500 }}>A carregar histórico...</p>
              </div>
            ) : (() => {
              const filteredLogs = sentMessages.filter(log => {
                const matchesChannel = logsChannelFilter === "ALL" || log.channel === logsChannelFilter;
                const searchLower = logsSearchTerm.toLowerCase();
                const guestName = log.guest?.name || "";
                const matchesSearch = guestName.toLowerCase().includes(searchLower) ||
                  log.recipient.includes(searchLower) ||
                  log.message.toLowerCase().includes(searchLower);
                return matchesChannel && matchesSearch;
              });

              if (filteredLogs.length === 0) {
                return (
                  <div style={{ textAlign: "center", padding: "3rem 1.5rem", background: "hsl(var(--card))", border: "1px dashed hsl(var(--border))", borderRadius: "16px" }}>
                    <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
                      Nenhuma mensagem enviada encontrada.
                    </p>
                  </div>
                );
              }

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {filteredLogs.map(log => {
                    const date = new Date(log.createdAt);
                    const formattedDate = date.toLocaleDateString("pt-MZ", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric"
                    });
                    const formattedTime = date.toLocaleTimeString("pt-MZ", {
                      hour: "2-digit",
                      minute: "2-digit"
                    });

                    return (
                      <div
                        key={log.id}
                        style={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "16px",
                          padding: "1.25rem",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.75rem",
                          boxShadow: "0 4px 12px hsl(var(--fg) / 0.01)"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
                          <div>
                            <h4 style={{ fontWeight: 600, fontSize: "1rem", color: "hsl(var(--fg))", margin: 0 }}>
                              {log.guest?.name || "Convidado Desconhecido"}
                            </h4>
                            <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", display: "block", marginTop: "0.15rem" }}>
                              Destinatário: {log.recipient}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                            {log.channel === "WHATSAPP" ? (
                              <span style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                background: "rgba(37, 211, 102, 0.1)",
                                color: "#25D366",
                                padding: "0.25rem 0.6rem",
                                borderRadius: "999px",
                                textTransform: "uppercase",
                                border: "1px solid rgba(37, 211, 102, 0.2)"
                              }}>
                                WhatsApp
                              </span>
                            ) : (
                              <span style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                background: "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2, var(--s))))",
                                color: "white",
                                padding: "0.25rem 0.6rem",
                                borderRadius: "999px",
                                textTransform: "uppercase"
                              }}>
                                SMS
                              </span>
                            )}

                            {log.status === "SENT" ? (
                              <span style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                background: "hsl(145 60% 50% / 0.1)",
                                color: "hsl(145 60% 50%)",
                                padding: "0.25rem 0.6rem",
                                borderRadius: "999px",
                                textTransform: "uppercase",
                                border: "1px solid hsl(145 60% 50% / 0.2)"
                              }}>
                                Enviado
                              </span>
                            ) : (
                              <span style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                background: "hsl(350 70% 50% / 0.1)",
                                color: "hsl(350 70% 50%)",
                                padding: "0.25rem 0.6rem",
                                borderRadius: "999px",
                                textTransform: "uppercase",
                                border: "1px solid hsl(350 70% 50% / 0.2)"
                              }}>
                                Falhou
                              </span>
                            )}
                          </div>
                        </div>

                        {(() => {
                          const isExpanded = expandedLogIds.includes(log.id);
                          const isLong = log.message.length > 150;
                          const displayMsg = isLong && !isExpanded ? log.message.slice(0, 150) + "\u2026" : log.message;
                          return (
                            <div>
                              <p style={{
                                margin: 0,
                                fontSize: "0.9rem",
                                color: "hsl(var(--fg))",
                                background: "hsl(var(--fg) / 0.02)",
                                padding: "0.75rem 1rem",
                                borderRadius: "10px",
                                border: "1px solid hsl(var(--border)/0.5)",
                                whiteSpace: "pre-wrap",
                                wordBreak: "break-word",
                                overflowWrap: "break-word"
                              }}>
                                {displayMsg}
                              </p>
                              {isLong && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedLogIds(prev =>
                                    isExpanded ? prev.filter(x => x !== log.id) : [...prev, log.id]
                                  )}
                                  style={{ marginTop: "0.35rem", background: "none", border: "none", cursor: "pointer", color: "hsl(var(--p))", fontSize: "0.78rem", fontWeight: 600, padding: 0 }}
                                >
                                  {isExpanded ? "Ver menos \u25b2" : "Ver mais \u25bc"}
                                </button>
                              )}
                            </div>
                          );
                        })()}

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem", color: "hsl(var(--fg2)/0.6)", flexWrap: "wrap", gap: "0.5rem" }}>
                          <span>
                            {formattedDate} às {formattedTime}
                            {log.messageId && <span style={{ marginLeft: "0.5rem" }}>· ID: {log.messageId}</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleResendFromLog(log)}
                            style={{
                              background: "hsl(var(--p)/0.08)",
                              border: "1px solid hsl(var(--p)/0.2)",
                              borderRadius: "999px",
                              padding: "0.25rem 0.75rem",
                              cursor: "pointer",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              color: "hsl(var(--p))",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.3rem"
                            }}
                          >
                            <Send size={11} /> Reenviar na Fila
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* FORMS */}
        {(showGuestForm || showTableForm) && (
          <div style={{ 
            position: "fixed", 
            inset: 0, 
            background: "rgba(0,0,0,0.5)", 
            backdropFilter: "blur(4px)", 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center", 
            zIndex: 300, 
            padding: "2rem 1rem",
            overflowY: "auto"
          }}>
            <div className="auth-card modal-container anim-up" style={{ 
              width: "100%", 
              maxWidth: 480, 
              maxHeight: "calc(100vh - 4rem)", 
              overflowY: "auto",
              boxSizing: "border-box"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
                <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                  {showGuestForm ? (editingGuestId ? "Editar Convidado" : "Novo Convidado") : "Nova Mesa"}
                </h2>
                <button onClick={() => { setShowGuestForm(false); setShowTableForm(false); }} className="btn btn-ghost" style={{ padding: "0.5rem" }}><X size={20} /></button>
              </div>

              {showGuestForm ? (
                <div>
                  {/* Tabs (only shown when editing a guest) */}
                  {editingGuestId && (
                    <div style={{
                      display: "flex",
                      borderBottom: "1px solid hsl(var(--border))",
                      marginBottom: "1.25rem",
                      gap: "0.75rem"
                    }}>
                      <button
                        type="button"
                        onClick={() => setGuestModalTab('details')}
                        style={{
                          padding: "0.6rem 0.5rem",
                          background: "none",
                          border: "none",
                          borderBottom: guestModalTab === 'details' ? "2px solid hsl(var(--p))" : "2px solid transparent",
                          color: guestModalTab === 'details' ? "hsl(var(--fg))" : "hsl(var(--fg2)/0.6)",
                          fontWeight: 600,
                          fontSize: "0.85rem",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem"
                        }}
                      >
                        <User size={15} />
                        <span>Detalhes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuestModalTab('messages')}
                        style={{
                          padding: "0.6rem 0.5rem",
                          background: "none",
                          border: "none",
                          borderBottom: guestModalTab === 'messages' ? "2px solid hsl(var(--p))" : "2px solid transparent",
                          color: guestModalTab === 'messages' ? "hsl(var(--fg))" : "hsl(var(--fg2)/0.6)",
                          fontWeight: 600,
                          fontSize: "0.85rem",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem"
                        }}
                      >
                        <MessageSquare size={15} />
                        <span>Mensagens</span>
                      </button>
                    </div>
                  )}

                  {guestModalTab === 'details' || !editingGuestId ? (
                    <form onSubmit={handleAddGuest} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                      <div className="field">
                        <label className="label">Nome do Convidado / Família</label>
                        <input type="text" required className="input" placeholder="Ex: Família Silva" value={guestForm.name} onChange={e => setGuestForm(p => ({ ...p, name: e.target.value }))} />
                      </div>
                      <div className="field">
                        <label className="label">Telemóvel (Opcional)</label>
                        <input type="tel" className="input" placeholder="84 000 0000" value={guestForm.phone} onChange={e => setGuestForm(p => ({ ...p, phone: e.target.value }))} />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                        <div className="field">
                          <label className="label">Nº de Pessoas</label>
                          <input type="number" min="1" className="input" value={guestForm.count} onChange={e => setGuestForm(p => ({ ...p, count: parseInt(e.target.value) || 1 }))} />
                        </div>
                        <div className="field">
                          <label className="label">Mesa (Opcional)</label>
                          <select className="input" value={guestForm.tableId} onChange={e => setGuestForm(p => ({ ...p, tableId: e.target.value }))}>
                            <option value="">Sem Mesa</option>
                            {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ color: "white", marginTop: "1rem" }}>
                        {editingGuestId ? "Salvar Alterações" : "Adicionar Convidado"}
                      </button>
                    </form>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                      {/* Message History Header */}
                      <div>
                        <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "0.5rem" }}>Histórico de Mensagens</h3>
                        {loadingLogs ? (
                          <div style={{ display: "flex", justifyContent: "center", padding: "1.5rem" }}>
                            <Loader2 size={24} className="spin" style={{ color: "hsl(var(--p))" }} />
                          </div>
                        ) : (() => {
                          const guestLogs = sentMessages.filter(log => log.guestId === editingGuestId);
                          if (guestLogs.length === 0) {
                            return (
                              <div style={{
                                padding: "1.5rem 1rem",
                                textAlign: "center",
                                borderRadius: "12px",
                                background: "hsl(var(--fg)/0.01)",
                                border: "1px dashed hsl(var(--border))",
                                color: "hsl(var(--fg2)/0.5)",
                                fontSize: "0.82rem"
                              }}>
                                Nenhuma mensagem enviada para este convidado.
                              </div>
                            );
                          }
                          return (
                            <div style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.75rem",
                              maxHeight: "180px",
                              overflowY: "auto",
                              paddingRight: "0.25rem"
                            }}>
                              {guestLogs.map(log => (
                                <div key={log.id} style={{
                                  padding: "0.75rem",
                                  borderRadius: "10px",
                                  background: "hsl(var(--fg)/0.02)",
                                  border: "1px solid hsl(var(--border)/0.5)",
                                  fontSize: "0.8rem",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "0.35rem"
                                }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <span style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: "0.4rem", color: "hsl(var(--fg))" }}>
                                      {log.channel === "WHATSAPP" ? "🟢 WhatsApp" : "🔵 SMS"}
                                      <span style={{
                                        fontSize: "0.7rem",
                                        padding: "0.1rem 0.45rem",
                                        borderRadius: "999px",
                                        background: log.status === "SENT" ? "hsl(145 60% 50%/0.1)" : "hsl(0 80% 60%/0.1)",
                                        color: log.status === "SENT" ? "hsl(145 60% 38%)" : "hsl(0 80% 60%)",
                                        fontWeight: 700
                                      }}>
                                        {log.status === "SENT" ? "Sucesso" : "Falhou"}
                                      </span>
                                    </span>
                                    <span style={{ color: "hsl(var(--fg2)/0.5)", fontSize: "0.72rem" }}>
                                      {new Date(log.createdAt).toLocaleDateString()} {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p style={{ margin: 0, color: "hsl(var(--fg2))", whiteSpace: "pre-wrap", lineHeight: 1.4 }}>
                                    {log.message}
                                  </p>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Send Message Section */}
                      <div style={{ borderTop: "1px solid hsl(var(--border))", paddingTop: "1.25rem" }}>
                        <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "0.75rem" }}>Enviar Nova Mensagem</h3>
                        {!(guestForm.phone && guestForm.phone.trim().length > 0) ? (
                          <div style={{
                            padding: "1rem",
                            borderRadius: "12px",
                            background: "hsl(35 80% 50%/0.08)",
                            border: "1px solid hsl(35 80% 50%/0.2)",
                            color: "hsl(35 80% 38%)",
                            fontSize: "0.82rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.5rem"
                          }}>
                            <Phone size={16} />
                            <span>
                              Adicione um telemóvel na aba{" "}
                              <button
                                type="button"
                                onClick={() => setGuestModalTab('details')}
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  color: "inherit",
                                  textDecoration: "underline",
                                  cursor: "pointer",
                                  fontWeight: 600,
                                  fontFamily: "inherit",
                                  fontSize: "inherit"
                                }}
                              >
                                "Detalhes"
                              </button>{" "}
                              para poder enviar mensagens directas.
                            </span>
                          </div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                            {/* Template selector pills */}
                            <div className="field">
                              <label className="label" style={{ fontSize: "0.78rem" }}>Selecione o Modelo</label>
                              <div style={{ display: "flex", gap: "0.5rem" }}>
                                {['invite', 'nudge', 'info'].map((t) => {
                                  const label = t === 'invite' ? 'Convite' : t === 'nudge' ? 'Lembrete' : 'Mesa';
                                  const emoji = t === 'invite' ? '📩' : t === 'nudge' ? '⏰' : '🎉';
                                  const isSelected = modalTemplateType === t;
                                  return (
                                    <button
                                      key={t}
                                      type="button"
                                      onClick={() => {
                                        setModalTemplateType(t as any);
                                      }}
                                      style={{
                                        flex: 1,
                                        padding: "0.45rem",
                                        borderRadius: "8px",
                                        border: isSelected ? "1px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                                        background: isSelected ? "hsl(var(--p)/0.08)" : "none",
                                        color: isSelected ? "hsl(var(--p))" : "hsl(var(--fg2))",
                                        fontSize: "0.76rem",
                                        fontWeight: 600,
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "0.3rem"
                                      }}
                                    >
                                      <span>{emoji} {label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Message Preview */}
                            <div className="field">
                              <label className="label" style={{ fontSize: "0.78rem" }}>Pré-visualização</label>
                              <div style={{
                                background: "hsl(var(--fg)/0.02)",
                                border: "1px solid hsl(var(--border)/0.5)",
                                borderRadius: "12px",
                                padding: "0.75rem 1rem",
                                fontSize: "0.8rem",
                                color: "hsl(var(--fg2))",
                                whiteSpace: "pre-wrap",
                                lineHeight: 1.4,
                                fontFamily: "var(--font)"
                              }}>
                                {getModalMessagePreview(modalTemplateType)}
                              </div>
                            </div>

                            {/* Send Button */}
                            <button
                              type="button"
                              onClick={handleModalSendWhatsApp}
                              className="btn btn-primary"
                              style={{ color: "white", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                            >
                              <Send size={14} />
                              <span>Enviar Mensagem</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleAddTable} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  <div className="field">
                    <label className="label">Nome da Mesa</label>
                    <input type="text" required className="input" placeholder="Ex: Mesa dos Noivos, Mesa 1..." value={tableForm.name} onChange={e => setTableForm(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label className="label">Capacidade (Lugares)</label>
                    <input type="number" min="1" className="input" value={tableForm.capacity} onChange={e => setTableForm(p => ({ ...p, capacity: parseInt(e.target.value) || 10 }))} />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ color: "white", marginTop: "1rem" }}>Criar Mesa</button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Dynamic confirmation modal */}
        {confirmModal && confirmModal.show && (
          <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
            <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
              <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
                <Trash2 size={24} color="hsl(0 80% 60%)" />
              </div>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
                {confirmModal.title}
              </h3>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
                {confirmModal.description}
              </p>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmModal(null)}>
                  Cancelar
                </button>
                <button
                  style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white", transition: "opacity 0.2s" }}
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(null);
                  }}>
                  {confirmModal.confirmText || "Confirmar"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
