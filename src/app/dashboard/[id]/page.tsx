"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  Heart, LogOut, Plus, Trash2, UserPlus, Calendar, ExternalLink,
  Settings, Check, Loader2, X, Save, Palette, ArrowLeft, ChevronRight, Copy, Share2, Layout, Users, BookOpen,
  Sparkles, Gift, Music, Image as ImgIcon, AlertTriangle
} from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests, saveGuest, deleteGuest,
  type Invitation, type Guest, calculateInvitationScore, getInvitationLevel,
  getMessages, type Message
} from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";

function formatDateBeautifully(dateStr: string | undefined): string {
  if (!dateStr) return "Data a definir";
  try {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      
      const d = new Date(year, monthIdx, day);
      if (isNaN(d.getTime())) return dateStr;
      
      const months = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
      ];
      const month = months[monthIdx];
      
      const weekdays = [
        "Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira",
        "Quinta-feira", "Sexta-feira", "Sábado"
      ];
      const weekday = weekdays[d.getDay()];
      
      return `${weekday}, ${day} de ${month} de ${year}`;
    }
    return dateStr;
  } catch (e) {
    return dateStr;
  }
}

export default function InvitationDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);

  const isReadOnly = false;
  const [guests, setGuests] = useState<Guest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCount, setNewCount] = useState(1);
  const [showCreatedModal, setShowCreatedModal] = useState(false);
  const [optHubCollapsed, setOptHubCollapsed] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);
  const prevScoreRef = React.useRef(0);
  const isFirstScoreCalc = React.useRef(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("created") === "true") {
        setShowCreatedModal(true);
      }
    }
  }, []);

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      if (user.role === "ADMIN") {
        router.push("/dashboard/admin");
        return;
      }
      if (!id) return;
      const data = await getInvitation(id as string);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }
      setInv(data);
      const guestsData = await getGuests(id as string);
      setGuests(guestsData);
      const messagesData = await getMessages(id as string);
      setMessages(messagesData);
      setLoading(false);
    }
    load();
  }, [id, router]);

  useEffect(() => {
    if (!inv) return;
    
    // Calculate the invite setup score locally
    const s = calculateInvitationScore(inv, guests.length);

    if (isFirstScoreCalc.current) {
      prevScoreRef.current = s;
      isFirstScoreCalc.current = false;
      return;
    }

    if (s === 100 && prevScoreRef.current < 100) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 7000);
      return () => clearTimeout(timer);
    }
    prevScoreRef.current = s;
  }, [inv, guests]);

  useEffect(() => {
    if (!inv || inv.isPaid || !inv.payment || inv.payment.status !== "PENDING") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments?invitationId=${id}`);
        if (res.ok) {
          const paymentData = await res.json();
          if (paymentData && paymentData.status !== "PENDING") {
            const updatedInv = await getInvitation(id as string);
            if (updatedInv) {
              setInv(updatedInv);
              if (updatedInv.isPaid) {
                setShowConfetti(true);
                setTimeout(() => setShowConfetti(false), 7000);
              }
            }
          }
        }
      } catch (error) {
        console.error("Error polling payment status in dashboard:", error);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [inv, id]);

  if (loading || !inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  const tmpl = getTemplate(inv.templateId || "onyx");
  const totalGuests = guests.reduce((a, g) => a + g.count, 0);
  const confirmed = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);
  const pending = guests.filter(g => g.status === "PENDING").reduce((a, g) => a + g.count, 0);

  // ── Invite Setup Score ──────────────────────────────────────────────
  const hasMusic = !!inv.musicUrl && inv.musicUrl !== "none";
  const prefersNoMusic = inv.musicUrl === "none";
  const isMusicSet = hasMusic || prefersNoMusic;

  const hasGallery = inv.galleryImages && inv.galleryImages.length > 0;
  const isGalleryEnabled = !!inv.showGallery;
  
  const hasStory = !!inv.showStory && !!inv.storyContent && inv.storyContent.trim().length > 0;
  const isStorySet = !inv.showStory || hasStory;

  const hasCustomColors = !!inv.customColors && Object.keys(inv.customColors).length > 0;
  
  const hasRegistry = !!inv.showRegistry && ((inv.registryItems && inv.registryItems.length > 0) || (inv.registryAccounts && inv.registryAccounts.length > 0));
  const isRegistrySet = !inv.showRegistry || hasRegistry;

  const hasEffect = !!inv.specialEffect && inv.specialEffect !== "none";
  const effectLabel = inv.specialEffect === "petals" ? "Pétalas 🌸" :
                      inv.specialEffect === "confetti" ? "Confettis 🎉" :
                      inv.specialEffect === "hearts" ? "Corações 💕" :
                      inv.specialEffect === "stars" ? "Estrelas ✨" :
                      inv.specialEffect === "bubbles" ? "Bolhas 🫧" : "Nenhum 🚫";

  // Feature-based gamification (no text fields)
  const hasCouplePhotos = !!inv.brideImage && !!inv.groomImage;
  const hasSplash = !!inv.splashImage;
  const hasProgram = inv.programItems && inv.programItems.length > 0;
  const hasGuestsAdded = guests.length > 0;

  // Setup score — 9 categories, 100 points total
  const score = calculateInvitationScore(inv, guests.length);

  // ── Guest Engagement Score ──────────────────────────────────────────
  const engagementScore = totalGuests > 0
    ? Math.round((confirmed / totalGuests) * 100)
    : 0;

  const tmplName = inv.templateId ? (inv.templateId.charAt(0).toUpperCase() + inv.templateId.slice(1)) : "Onyx";

  // Dynamic Level/Title of the Couple
  const level = getInvitationLevel(score);
  const levelTitle = level.title;
  const levelDesc = level.desc;
  const levelColor = level.color;
  const levelBg = level.bgColor;

  // Dynamic Cupid Tip
  let cupidTip = {
    title: "Tudo Perfeito! 🎉",
    text: "O vosso convite atingiu a excelência máxima. Estão prontos para partilhar o vosso amor com o mundo e receber as confirmações!",
    actionText: "Partilhar Conquista",
    actionUrl: null as string | null,
  };

  if (!hasCouplePhotos) {
    cupidTip = {
      title: "Fotos dos Noivos 💑",
      text: "Coloque as vossas fotos pessoais no convite! As fotos do noivo e da noiva são o coração visual do convite e deixam os convidados ansiosos.",
      actionText: "Carregar Fotos",
      actionUrl: `/dashboard/${id}/settings?tab=Media`,
    };
  } else if (!hasSplash) {
    cupidTip = {
      title: "Foto de Capa 🖼️",
      text: "A foto de abertura é a primeira coisa que os convidados veem! Escolha um momento especial do casal para criar uma primeira impressão inesquecível.",
      actionText: "Definir Capa",
      actionUrl: `/dashboard/${id}/settings?tab=Media`,
    };
  } else if (!hasGuestsAdded) {
    cupidTip = {
      title: "Lista de Convidados 👥",
      text: "Os vossos convidados são a alma da festa! Adicione pelo menos uma pessoa à lista para começar a receber as confirmações de presença.",
      actionText: "Adicionar Convidado",
      actionUrl: `/dashboard/${id}/guests`,
    };
  } else if (!isMusicSet) {
    cupidTip = {
      title: "Trilha Sonora do Amor 🎵",
      text: "Sabia que convites com uma música romântica de fundo aumentam o engajamento e a velocidade de resposta dos convidados em até 40%? Escolha a vossa canção especial!",
      actionText: "Escolher Música",
      actionUrl: `/dashboard/${id}/settings?tab=Media`,
    };
  } else if (!hasGallery) {
    cupidTip = {
      title: "Álbum de Fotos 📸",
      text: "Uma imagem vale mais que mil palavras! Carregue as vossas fotos favoritas juntos para partilhar a beleza da vossa jornada com os convidados.",
      actionText: "Carregar Fotos",
      actionUrl: `/dashboard/${id}/settings?tab=Media`,
    };
  } else if (!hasProgram) {
    cupidTip = {
      title: "Programa do Dia 📋",
      text: "Partilhe o programa do vosso dia especial! Os convidados adoram saber o que os espera: cerimónia, cocktail, jantar, dança...",
      actionText: "Adicionar Programa",
      actionUrl: `/dashboard/${id}/settings?tab=Seções`,
    };
  } else if (!isGalleryEnabled) {
    cupidTip = {
      title: "Galeria Invisível? ✨",
      text: "Carregou fotos maravilhosas, mas a seção da Galeria ainda está oculta! Ative a galeria de fotos para que ela apareça no convite público.",
      actionText: "Ativar Seção",
      actionUrl: `/dashboard/${id}/settings?tab=Seções`,
    };
  } else if (!isStorySet) {
    cupidTip = {
      title: "História do Casal 📖",
      text: "Os vossos convidados adoram saber os detalhes! Conte como se conheceram ou o momento do pedido para emocionar a todos.",
      actionText: "Escrever História",
      actionUrl: `/dashboard/${id}/settings?tab=Seções`,
    };
  } else if (!isRegistrySet) {
    cupidTip = {
      title: "Lista de Presentes ou Banco 🎁",
      text: "Facilitar a forma de presentear é um ato de atenção para com os convidados. Adicione os vossos dados bancários ou lista de presentes!",
      actionText: "Configurar Presentes",
      actionUrl: `/dashboard/${id}/settings?tab=Presentes`,
    };
  } else if (inv.showSeating && guests.filter(g => g.status === "CONFIRMED" && !g.tableId).length > 0) {
    const unseatedCount = guests.filter(g => g.status === "CONFIRMED" && !g.tableId).reduce((acc, g) => acc + g.count, 0);
    cupidTip = {
      title: "Organizar as Mesas 🪑",
      text: `Tem ${unseatedCount} ${unseatedCount === 1 ? "lugar confirmado que ainda não está" : "lugares confirmados que ainda não estão"} atribuídos a nenhuma mesa. Organize os seus convidados!`,
      actionText: "Organizar Mesas",
      actionUrl: `/dashboard/${id}/guests?tab=tables`,
    };
  }


  const getPaymentStatus = () => {
    if (inv.isPaid) {
      return {
        label: "Plano Ativo",
        color: "hsl(145 60% 45%)",
        bgColor: "hsl(145 60% 50%/0.08)",
        borderColor: "hsl(145 60% 50%/0.2)",
        tierLabel: inv.tier === "tier3" ? "Premium" : inv.tier === "tier2" ? "Standard" : "Básico",
        actionText: null,
        actionUrl: null,
      };
    }

    if (inv.payment) {
      if (inv.payment.status === "PENDING") {
        return {
          label: "Pagamento em Validação",
          color: "hsl(45 90% 50%)",
          bgColor: "hsl(45 90% 55%/0.08)",
          borderColor: "hsl(45 90% 55%/0.2)",
          tierLabel: inv.payment.tier === "tier3" ? "Premium" : inv.payment.tier === "tier2" ? "Standard" : "Básico",
          actionText: "Ver Detalhes",
          actionUrl: `/dashboard/${id}/upgrade`,
        };
      }
      if (inv.payment.status === "REJECTED") {
        return {
          label: "Pagamento Rejeitado",
          color: "hsl(0 80% 55%)",
          bgColor: "hsl(0 80% 60%/0.08)",
          borderColor: "hsl(0 80% 60%/0.2)",
          tierLabel: inv.payment.tier === "tier3" ? "Premium" : inv.payment.tier === "tier2" ? "Standard" : "Básico",
          actionText: "Submeter Novamente",
          actionUrl: `/dashboard/${id}/upgrade`,
        };
      }
    }

    return {
      label: "Demonstração (Não Pago)",
      color: "hsl(280 80% 55%)",
      bgColor: "hsl(280 80% 50%/0.08)",
      borderColor: "hsl(280 80% 50%/0.2)",
      tierLabel: "Gratuito",
      actionText: "Ativar Convite",
      actionUrl: `/dashboard/${id}/upgrade`,
    };
  };

  const status = getPaymentStatus();

  const togglePublish = async () => {
    if (!inv) return;
    if (isReadOnly) {
      alert("Não é permitido alterar a publicação do convite quando faltam menos de 60 dias para o evento.");
      return;
    }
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
      }
    });
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const g: any = { 
      invitationId: id as string, 
      name: newName, 
      count: newCount, 
      status: "PENDING" 
    };
    const saved = await saveGuest(g);
    if (saved) {
      setGuests(prev => [...prev, saved]);
      setNewName(""); setNewCount(1); setShowForm(false);
    }
  };

  const handleRemoveGuest = async (gId: string) => {
    const ok = await deleteGuest(gId);
    if (ok) setGuests(prev => prev.filter(g => g.id !== gId));
  };

  const handleToggleStatus = async (gId: string) => {
    const g = guests.find(x => x.id === gId)!;
    const newStatus = g.status === "CONFIRMED" ? "PENDING" : "CONFIRMED";
    const updated = await saveGuest({ ...g, status: newStatus });
    if (updated) {
      setGuests(prev => prev.map(x => x.id === gId ? updated : x));
    }
  };

  return (
    <>
      <ConfettiCelebration active={showConfetti} />
      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 768px) {
          .guests-stats-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
          }
          .guests-stats-grid > a {
            padding: 0.85rem !important;
          }
          .show-mobile-inline-block {
            display: inline-block !important;
          }
          .banner-actions-row {
            padding: 1rem !important;
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .banner-action-buttons {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
            width: 100% !important;
          }
          .banner-action-buttons .btn {
            width: 100% !important;
            justify-content: center !important;
            padding: 0.65rem 0.5rem !important;
            font-size: 0.82rem !important;
          }
          .banner-template-badge {
            width: 100% !important;
            justify-content: center !important;
            text-align: center !important;
          }
          .couple-grid {
            grid-template-columns: 1fr !important;
            gap: 0.75rem !important;
          }
          .couple-card {
            padding: 1rem 1.25rem !important;
            gap: 1rem !important;
          }
          .editor-glass-container {
            padding: 1.5rem !important;
            border-radius: 1.75rem !important;
          }
          .editor-glass-content {
            min-width: 100% !important;
          }
          .banner-hero-title {
            left: 1rem !important;
            bottom: 1rem !important;
            right: 1rem !important;
          }
          .banner-hero-title h2 {
            font-size: 1.3rem !important;
          }
        }
        @keyframes beat {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        .beat-animation {
          animation: beat 1.2s infinite ease-in-out;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.08); }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href="/dashboard" className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Todos os Convites</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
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
              onClick={togglePublish} disabled={isReadOnly}>
              {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main">
        {isReadOnly && (
          <div style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            borderRadius: "1rem",
            padding: "1rem 1.25rem",
            marginBottom: "1.5rem",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            color: "rgb(239, 68, 68)"
          }}>
            <AlertTriangle size={20} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>
              Edição Bloqueada: Faltam menos de 60 dias para o evento. Não é possível alterar as configurações ou publicação do convite.
            </span>
          </div>
        )}

        {/* Payment Status Banner */}
        <div 
          style={{ 
            display: "flex", 
            justifyContent: "space-between", 
            alignItems: "center", 
            background: status.bgColor, 
            border: `1px solid ${status.borderColor}`, 
            borderRadius: "1.25rem", 
            padding: "1rem 1.5rem", 
            marginBottom: "2rem",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div 
              style={{ 
                width: "10px", 
                height: "10px", 
                borderRadius: "50%", 
                background: status.color,
                animation: !inv.isPaid && inv.payment?.status !== "PENDING" ? "pulse 2s infinite ease-in-out" : "none" 
              }} 
            />
            <span style={{ fontSize: "0.9rem", fontWeight: 500, color: "hsl(var(--fg2))" }}>
              Estado do Convite: <strong style={{ color: "hsl(var(--fg))" }}>{status.label}</strong>
              {status.tierLabel && (
                <span> · Plano: <strong style={{ color: status.color }}>{status.tierLabel}</strong></span>
              )}
            </span>
          </div>
          {status.actionText && status.actionUrl && (
            <Link 
              href={status.actionUrl} 
              className="btn btn-primary" 
              style={{ 
                padding: "0.4rem 1.25rem", 
                fontSize: "0.82rem", 
                fontWeight: 700,
                color: "white"
              }}
            >
              {status.actionText} <ChevronRight size={14} style={{ verticalAlign: "middle" }} />
            </Link>
          )}
        </div>

        {/* Stats */}
        <div className="guests-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: "1rem", marginBottom: "2rem" }}>
          {[
            { label: "Total Convidados", value: totalGuests, color: "hsl(var(--fg))", filter: "ALL" },
            { label: "Confirmados", value: confirmed, color: "hsl(145 60% 50%)", filter: "CONFIRMED" },
            { label: "Pendentes", value: pending, color: "hsl(45 90% 55%)", filter: "PENDING" },
            { label: "Recusados", value: guests.filter(g => g.status === "DECLINED").reduce((a,g)=>a+g.count,0), color: "hsl(0 80% 60%)", filter: "DECLINED" },
          ].map((s, i) => (
            <Link 
              key={i} 
              href={`/dashboard/${id}/guests?filter=${s.filter}`}
              style={{ textDecoration: "none", cursor: "pointer" }}
              className="stat-card hover-scale"
            >
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            </Link>
          ))}
        </div>

        {/* Invitation banner */}
        <div style={{ borderRadius: "1.75rem", overflow: "hidden", marginBottom: "2rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
          {/* Hero image */}
          <div style={{ position: "relative", height: 200 }}>
            <img src={inv.splashImage || "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070"} alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.85), transparent)" }} />
            <div className="banner-hero-title" style={{ position: "absolute", bottom: "1.5rem", left: "2rem" }}>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 700, color: "white", marginBottom: "0.35rem" }}>
                {inv.title}
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 600, color: "hsl(var(--p))" }}>
                <Calendar size={14} /> {formatDateBeautifully(inv.eventDate)}
                {inv.location && <span style={{ color: "rgba(255,255,255,0.6)" }}> · {inv.location}</span>}
              </div>
            </div>
          </div>

          {/* Action bar */}
          <div className="banner-actions-row" style={{ padding: "1rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
            <div className="banner-action-buttons" style={{ display: "flex", gap: "0.75rem" }}>
              <Link href={`/invite/${inv.id}`} target="_blank" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
                <ExternalLink size={15} /> Ver Convite
              </Link>
              <Link href={`/dashboard/${id}/guests`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
                <Users size={15} /> Convidados &amp; Mesas
              </Link>
              <Link href={`/dashboard/${id}/messages`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
                <BookOpen size={15} /> Mural
              </Link>
              <Link href={`/dashboard/${id}/settings`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
                <Settings size={15} /> Configurações
              </Link>
            </div>
            {/* Template indicator */}
            <Link href={`/templates?invId=${inv.id}`} className="banner-template-badge hover-scale" style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem", fontWeight: 700, color: "hsl(var(--fg2))", textDecoration: "none", cursor: "pointer", padding: "0.35rem 0.75rem", borderRadius: "999px", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", transition: "all 0.2s" }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})` }} />
              <span>Template: <strong style={{ color: "hsl(var(--fg))" }}>{tmpl.name}</strong> · {tmpl.category}</span>
              <span style={{ color: "hsl(var(--p))", fontSize: "0.7rem", marginLeft: "0.25rem", borderBottom: "1px dashed hsl(var(--p))" }}>Alterar</span>
            </Link>
          </div>
        </div>

        {/* Invitation Optimization Hub */}
        {(() => {
          const tasks = [
            {
              id: "couplePhotos",
              label: "Fotos dos Noivos 💑",
              done: hasCouplePhotos,
              desc: "Carregue as fotos da noiva e do noivo. São o coração visual do convite e deixam os convidados ansiosos!",
              tab: "Media",
              actionText: "Carregar Fotos",
              statusText: hasCouplePhotos ? "✓ Pronto" : "Pendente",
              statusColor: hasCouplePhotos ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: hasCouplePhotos ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "splash",
              label: "Foto de Capa 🖼️",
              done: hasSplash,
              desc: "A imagem de abertura é a primeira coisa que os convidados veem. Escolha um momento especial do casal!",
              tab: "Media",
              actionText: "Definir Capa",
              statusText: hasSplash ? "✓ Pronto" : "Pendente",
              statusColor: hasSplash ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: hasSplash ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "music",
              label: "Música de Fundo 🎵",
              done: isMusicSet,
              isOptional: true,
              desc: "Adicione uma trilha sonora romântica ou confirme a opção de não ter música no convite.",
              tab: "Media",
              actionText: "Carregar Música",
              statusText: prefersNoMusic ? "✓ Sem Música" : hasMusic ? "✓ Pronto" : "Pendente",
              statusColor: isMusicSet ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: isMusicSet ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "gallery",

              label: "Álbum de Fotos 📸",
              done: hasGallery,
              isOptional: true,
              desc: "Carregue fotos especiais do casal no álbum para compartilhar os vossos momentos juntos.",
              tab: "Media",
              actionText: "Carregar Fotos",
              statusText: hasGallery ? "✓ Pronto" : "Pendente",
              statusColor: hasGallery ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: hasGallery ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "showGallery",
              label: "Mostrar Galeria ✨",
              done: isGalleryEnabled,
              isOptional: true,
              desc: "Ative a exibição da galeria de fotos nas seções públicas do seu convite.",
              tab: "Seções",
              actionText: "Ativar Galeria",
              statusText: isGalleryEnabled ? "✓ Pronto" : "Pendente",
              statusColor: isGalleryEnabled ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: isGalleryEnabled ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "story",
              label: "História do Casal 📖",
              done: isStorySet,
              isOptional: true,
              desc: "Escreva como se conheceram ou oculte esta seção nas configurações se preferir não mostrar.",
              tab: "Seções",
              actionText: "Definir História",
              statusText: !inv.showStory ? "✓ Oculto" : hasStory ? "✓ Pronto" : "Pendente",
              statusColor: isStorySet ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: isStorySet ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "program",
              label: "Programa do Dia 📋",
              done: !!hasProgram,
              isOptional: true,
              desc: "Partilhe o programa detalhado do vosso dia: cerimónia, cocktail, jantar e dança. Os convidados adoram!",
              tab: "Seções",
              actionText: "Criar Programa",
              statusText: hasProgram ? "✓ Pronto" : "Pendente",
              statusColor: hasProgram ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: hasProgram ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "design",
              label: "Estilo & Cores Únicas 🎨",
              done: true,
              desc: `O vosso convite está a usar o estilo '${tmplName}'. Pode alterar para outro template ou personalizar as cores se desejar.`,
              tab: "Geral",
              actionText: "Mudar Cores",
              statusText: hasCustomColors ? "✓ Personalizado" : `✓ Estilo: ${tmplName}`,
              statusColor: "hsl(145 60% 50%)",
              statusBg: "hsl(145 60% 50%/0.08)"
            },
            {
              id: "effects",
              label: "Efeitos Especiais 🪄",
              done: true,
              isOptional: true,
              desc: "Dê um toque mágico ativando chuva de pétalas, estrelas, bolhas ou corações flutuantes nas Definições.",
              tab: "Avançado",
              actionText: "Ativar Efeitos",
              statusText: hasEffect ? `✓ Ativo: ${effectLabel.split(' ')[0]}` : "✓ Sem Efeitos",
              statusColor: "hsl(145 60% 50%)",
              statusBg: "hsl(145 60% 50%/0.08)"
            },
            {
              id: "registry",
              label: "Lista de Presentes ou Banco 🎁",
              done: isRegistrySet,
              isOptional: true,
              desc: "Configure a lista de presentes ou conta bancária para receber as vossas ofertas, ou oculte esta seção.",
              tab: "Presentes",
              actionText: "Criar Lista",
              statusText: !inv.showRegistry ? "✓ Oculto" : hasRegistry ? "✓ Pronto" : "Pendente",
              statusColor: isRegistrySet ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: isRegistrySet ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            },
            {
              id: "guests",
              label: "Lista de Convidados 👥",
              done: hasGuestsAdded,
              desc: "Adicione pelo menos 1 convidado à lista de presença para começar a gerir os RSVPs e presenças do vosso dia.",
              tab: "Convidados",
              actionText: "Adicionar Convidado",
              statusText: hasGuestsAdded ? "✓ Pronto" : "Pendente",
              statusColor: hasGuestsAdded ? "hsl(145 60% 50%)" : "hsl(var(--p))",
              statusBg: hasGuestsAdded ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)"
            }
          ];

          const pendingCount = tasks.filter(t => !t.done).length;

          if (optHubCollapsed) {
            return (
              <div style={{ 
                background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))", 
                backdropFilter: "blur(24px)",
                WebkitBackdropFilter: "blur(24px)",
                border: "1px solid hsl(var(--border))", 
                borderRadius: "1.25rem", 
                padding: "1rem 1.5rem", 
                marginBottom: "2rem",
                boxShadow: "0 8px 30px rgba(0, 0, 0, 0.04)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Sparkles size={16} color="hsl(var(--p))" className={score < 100 ? "beat-animation" : undefined} />
                    <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "hsl(var(--fg))" }}>Centro de Excelência</span>
                  </div>
                  <div style={{ width: 1, height: 16, background: "hsl(var(--border))" }} />
                  <span style={{ 
                    fontSize: "0.78rem", 
                    fontWeight: 800, 
                    color: score === 100 ? "hsl(145 60% 45%)" : "hsl(var(--p))", 
                    background: score === 100 ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)",
                    padding: "0.2rem 0.65rem", 
                    borderRadius: "999px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem"
                  }}>
                    Força do Convite: {score}%
                  </span>
                  <span style={{ 
                    fontSize: "0.75rem", 
                    fontWeight: 700, 
                    color: levelColor, 
                    background: levelBg,
                    padding: "0.2rem 0.65rem", 
                    borderRadius: "999px",
                    display: "inline-flex",
                    alignItems: "center"
                  }}>
                    {levelTitle}
                  </span>
                  {pendingCount > 0 && (
                    <span style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>
                      · {pendingCount} {pendingCount === 1 ? "recomendação pendente" : "recomendações pendentes"}
                    </span>
                  )}
                </div>
                
                <button 
                  onClick={() => setOptHubCollapsed(false)}
                  className="btn btn-ghost"
                  style={{ 
                    padding: "0.45rem 1rem", 
                    fontSize: "0.8rem", 
                    fontWeight: 700, 
                    borderRadius: "999px", 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "0.35rem",
                    border: "1px solid hsl(var(--border))",
                    background: "hsl(var(--card2))"
                  }}
                >
                  Otimizar Convite <ChevronRight size={14} style={{ transform: "rotate(90deg)", color: "hsl(var(--p))" }} />
                </button>
              </div>
            );
          }

          return (
            <div style={{ 
              background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))", 
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: "1px solid hsl(var(--border))", 
              borderRadius: "1.75rem", 
              padding: "2rem", 
              marginBottom: "2.5rem",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.05)"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.5rem", marginBottom: "1.5rem" }}>
                <div>
                  <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Sparkles size={20} color="hsl(var(--p))" /> Centro de Excelência do Convite
                  </h3>
                  <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginBottom: "0.5rem" }}>
                    Siga as recomendações abaixo para que o vosso convite digital fique 100% incrível e completo!
                  </p>
                  <div style={{ display: "inline-flex", flexDirection: "column", gap: "0.25rem", marginBottom: "0.5rem" }}>
                    <span style={{ 
                      fontSize: "0.8rem", 
                      fontWeight: 700, 
                      color: levelColor, 
                      background: levelBg,
                      padding: "0.25rem 0.75rem", 
                      borderRadius: "0.5rem",
                      border: `1px solid ${levelColor}20`,
                      width: "fit-content"
                    }}>
                      Nível Atual: <strong>{levelTitle}</strong>
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.8)" }}>{levelDesc}</span>
                    <button
                      className="btn btn-ghost"
                      onClick={() => setShowShareModal(true)}
                      style={{
                        padding: "0.3rem 0.75rem",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        borderRadius: "0.5rem",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--card2))",
                        marginTop: "0.5rem",
                        color: "hsl(var(--p))",
                        width: "fit-content",
                        cursor: "pointer",
                        transition: "all 0.2s ease"
                      }}
                    >
                      <Share2 size={13} /> Partilhar Conquista 🌟
                    </button>
                  </div>
                </div>
                
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div style={{ width: 65, height: 65, display: "flex", alignItems: "center", justifyContent: "center", marginRight: "0.25rem" }} title="Complete tarefas para construir o vosso bolo de casamento! 🎂">
                    <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%", filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.03))" }}>
                      {/* Base Plate */}
                      <line x1="10" y1="90" x2="90" y2="90" stroke="hsl(var(--border))" strokeWidth="4" strokeLinecap="round" />
                      
                      {/* Tier 1 (Base) - active if score >= 40 */}
                      <rect 
                        x="20" y="65" width="60" height="25" rx="3" 
                        fill={score >= 40 ? "url(#cake-gradient-1)" : "none"} 
                        stroke={score >= 40 ? "hsl(var(--p))" : "hsl(var(--border))"} 
                        strokeWidth="3" 
                        strokeDasharray={score >= 40 ? "none" : "3 3"}
                        style={{ transition: "all 0.5s ease" }}
                      />
                      
                      {/* Tier 2 (Middle) - active if score >= 70 */}
                      <rect 
                        x="30" y="43" width="40" height="22" rx="3" 
                        fill={score >= 70 ? "url(#cake-gradient-2)" : "none"} 
                        stroke={score >= 70 ? "hsl(280 80% 50%)" : "hsl(var(--border))"} 
                        strokeWidth="3" 
                        strokeDasharray={score >= 70 ? "none" : "3 3"}
                        style={{ transition: "all 0.5s ease" }}
                      />

                      {/* Tier 3 (Top) - active if score >= 90 */}
                      <rect 
                        x="40" y="23" width="20" height="20" rx="2" 
                        fill={score >= 90 ? "url(#cake-gradient-3)" : "none"} 
                        stroke={score >= 90 ? "hsl(340 80% 50%)" : "hsl(var(--border))"} 
                        strokeWidth="3" 
                        strokeDasharray={score >= 90 ? "none" : "3 3"}
                        style={{ transition: "all 0.5s ease" }}
                      />

                      {/* Cake Topper (Heart) - active if score === 100 */}
                      <g transform="translate(50, 13)">
                        <path 
                          d="M-4,0 C-7,-3 -7,-7 -4,-9 C-1,-10 0,-7 0,-7 C0,-7 1,-10 4,-9 C7,-7 7,-3 4,0 L0,4 Z" 
                          fill={score === 100 ? "hsl(340 80% 55%)" : "none"} 
                          stroke={score === 100 ? "hsl(340 80% 55%)" : "hsl(var(--border))"} 
                          strokeWidth="2" 
                          className={score === 100 ? "beat-animation" : undefined}
                          style={{ transition: "all 0.5s ease" }}
                        />
                      </g>

                      <defs>
                        <linearGradient id="cake-gradient-1" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--p)/0.8)" />
                          <stop offset="100%" stopColor="hsl(var(--p))" />
                        </linearGradient>
                        <linearGradient id="cake-gradient-2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(280 80% 60%/0.8)" />
                          <stop offset="100%" stopColor="hsl(280 80% 50%)" />
                        </linearGradient>
                        <linearGradient id="cake-gradient-3" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(340 80% 60%/0.8)" />
                          <stop offset="100%" stopColor="hsl(340 80% 50%)" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(var(--fg2))" }}>Força do Convite</div>
                    <div style={{ fontSize: "1.75rem", fontWeight: 800, color: score === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))" }}>{score}%</div>
                  </div>
                  <div style={{ width: 60, height: 60, borderRadius: "50%", background: "hsl(var(--card2))", border: "4px solid hsl(var(--border))", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                    <div style={{ 
                      position: "absolute", 
                      inset: -4, 
                      borderRadius: "50%", 
                      border: `4px solid ${score === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))"}`, 
                      clipPath: `polygon(50% 50%, 50% 0%, ${score >= 25 ? "100% 0%," : ""} ${score >= 50 ? "100% 100%," : ""} ${score >= 75 ? "0% 100%," : ""} ${score >= 100 ? "0% 0%," : ""} 50% 0%)`,
                      transition: "all 0.5s ease"
                    }} />
                    <Sparkles size={22} color={score === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))"} className={score === 100 ? "beat-animation" : undefined} />
                  </div>
                  <button 
                    onClick={() => setOptHubCollapsed(true)}
                    className="btn btn-ghost"
                    style={{ 
                      padding: "0.45rem 1rem", 
                      fontSize: "0.8rem", 
                      fontWeight: 700, 
                      borderRadius: "999px", 
                      display: "flex", 
                      alignItems: "center", 
                      gap: "0.35rem",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card2))"
                    }}
                  >
                    Ocultar <ChevronRight size={14} style={{ transform: "rotate(-90deg)", color: "hsl(var(--p))" }} />
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div style={{ width: "100%", height: "8px", borderRadius: "999px", background: "hsl(var(--border))", overflow: "hidden", marginBottom: "2rem" }}>
                <div style={{ 
                  height: "100%", 
                  width: `${score}%`, 
                  background: score === 100 ? "hsl(145 60% 50%)" : "linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))", 
                  borderRadius: "999px", 
                  transition: "width 0.6s cubic-bezier(0.4, 0, 0.2, 1)" 
                }} />
              </div>

              {/* Dicas do Cupido Bubble */}
              <div style={{
                background: "linear-gradient(135deg, hsl(340 85% 60%/0.07), hsl(350 90% 65%/0.03))",
                border: "1px solid hsl(340 85% 60%/0.12)",
                borderRadius: "1.25rem",
                padding: "1.25rem 1.5rem",
                marginBottom: "2rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1.5rem",
                flexWrap: "wrap",
                position: "relative",
                overflow: "hidden",
                boxShadow: "0 4px 15px rgba(219, 39, 119, 0.02)"
              }}>
                <div style={{ position: "absolute", width: 80, height: 80, borderRadius: "50%", background: "hsl(340 85% 60%/0.02)", top: -30, left: -30 }} />
                
                <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start", flex: 1, minWidth: 260 }}>
                  <div style={{ 
                    fontSize: "2rem", 
                    lineHeight: 1, 
                    transform: "rotate(-10deg)", 
                    filter: "drop-shadow(0 2px 5px rgba(219,39,119,0.15))"
                  }}>
                    💘
                  </div>
                  <div>
                    <h4 style={{ 
                      fontFamily: "var(--serif)", 
                      fontSize: "1.05rem", 
                      fontWeight: 700, 
                      color: "hsl(340 85% 55%)", 
                      marginBottom: "0.25rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.35rem" 
                    }}>
                      Dicas do Cupido: {cupidTip.title}
                    </h4>
                    <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5 }}>
                      {cupidTip.text}
                    </p>
                  </div>
                </div>

                {cupidTip.actionUrl ? (
                  <Link 
                    href={cupidTip.actionUrl}
                    className="btn hover-scale"
                    style={{ 
                      padding: "0.5rem 1.25rem", 
                      fontSize: "0.8rem", 
                      fontWeight: 700, 
                      color: "white", 
                      background: "linear-gradient(135deg, hsl(340 80% 55%), hsl(350 85% 50%))",
                      border: "none",
                      borderRadius: "999px",
                      boxShadow: "0 4px 12px rgba(219, 39, 119, 0.15)",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem",
                      textDecoration: "none"
                    }}
                  >
                    {cupidTip.actionText} →
                  </Link>
                ) : (
                  <button 
                    onClick={() => setShowShareModal(true)}
                    className="btn hover-scale"
                    style={{ 
                      padding: "0.5rem 1.25rem", 
                      fontSize: "0.8rem", 
                      fontWeight: 700, 
                      color: "white", 
                      background: "linear-gradient(135deg, hsl(340 80% 55%), hsl(350 85% 50%))",
                      border: "none",
                      borderRadius: "999px",
                      boxShadow: "0 4px 12px rgba(219, 39, 119, 0.15)",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem"
                    }}
                  >
                    {cupidTip.actionText} 🌟
                  </button>
                )}
              </div>

              {/* Actionable recommendations list */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
                {tasks.map(task => (
                  <div 
                    key={task.id} 
                    style={{ 
                      background: "hsl(var(--card2)/0.4)", 
                      border: `1px solid ${task.done ? "hsl(145 60% 50%/0.15)" : "hsl(var(--border))"}`,
                      borderRadius: "1.25rem",
                      padding: "1.25rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      transition: "all 0.2s"
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem", gap: "0.5rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: "0.95rem", color: task.done ? "hsl(var(--fg))" : "hsl(var(--fg2))" }}>{task.label}</span>
                          {task.isOptional && (
                            <span style={{ 
                              fontSize: "0.65rem", 
                              fontWeight: 700, 
                              color: "hsl(var(--fg2)/0.6)", 
                              background: "hsl(var(--border))", 
                              padding: "0.08rem 0.35rem", 
                              borderRadius: "4px",
                              letterSpacing: "0.03em"
                            }}>
                              Opcional
                            </span>
                          )}
                        </div>
                        <span style={{ 
                          fontSize: "0.72rem", 
                          fontWeight: 800, 
                          color: task.statusColor,
                          background: task.statusBg,
                          padding: "0.15rem 0.5rem",
                          borderRadius: "999px",
                          whiteSpace: "nowrap"
                        }}>
                          {task.statusText}
                        </span>
                      </div>
                      <p style={{ fontSize: "0.82rem", color: "hsl(var(--fg2)/0.8)", lineHeight: 1.4 }}>{task.desc}</p>
                    </div>

                    {!task.done ? (
                      <Link 
                        href={task.tab === "Convidados" ? `/dashboard/${id}/guests` : `/dashboard/${id}/settings?tab=${task.tab}`}
                        className="btn btn-primary"
                        style={{ 
                          padding: "0.45rem 1rem", 
                          fontSize: "0.8rem", 
                          fontWeight: 700, 
                          color: "white", 
                          width: "100%",
                          textAlign: "center",
                          justifyContent: "center"
                        }}
                      >
                        {task.actionText} →
                      </Link>
                    ) : (
                      <div style={{ 
                        padding: "0.45rem 1rem", 
                        fontSize: "0.8rem", 
                        fontWeight: 700, 
                        color: "hsl(145 60% 45%)", 
                        textAlign: "center",
                        background: "hsl(145 60% 50%/0.05)",
                        borderRadius: "999px",
                        border: "1px solid hsl(145 60% 50%/0.1)"
                      }}>
                        ✓ Perfeito
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Couple photos */}
        <div className="couple-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "2.5rem" }}>
          {(["bride", "groom"] as const).map(who => (
            <div key={who} className="couple-card" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
              <img src={(who === "bride" ? inv.brideImage : inv.groomImage) || undefined} alt=""
                style={{ width: 64, height: 64, borderRadius: "1rem", objectFit: "cover", flexShrink: 0 }} />
              <div>
                <div className="label" style={{ marginBottom: "0.25rem" }}>{who === "bride" ? "A Noiva" : "O Noivo"}</div>
                <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{who === "bride" ? inv.brideName : inv.groomName}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Guest Engagement Score */}
        {(() => {
          const getEngagementLabel = (pct: number) => {
            if (totalGuests === 0) return { emoji: "💌", title: "Aguarda os Primeiros RSVPs", desc: "Adicione convidados e partilhe o link do convite para começar a receber confirmações de presença." };
            if (pct === 0) return { emoji: "📬", title: "Convites Enviados, RSVPs a Chegar!", desc: "Os convidados receberam o link. É normal demorar alguns dias — continue a acompanhar!" };
            if (pct < 25) return { emoji: "🌱", title: "A Crescer!", desc: `${confirmed} de ${totalGuests} confirmados. Partilhe o link novamente para acelerar as respostas.` };
            if (pct < 50) return { emoji: "🔥", title: "Engajamento a Aumentar!", desc: `Já confirmaram ${pct}% dos convidados. Estão a ir muito bem! Continue a acompanhar.` };
            if (pct < 75) return { emoji: "💪", title: "Mais de Metade Confirmada!", desc: `${confirmed} confirmados de ${totalGuests}! O salão começa a ganhar vida.` };
            if (pct < 100) return { emoji: "🎉", title: "Quase Completo!", desc: `Incrível! ${pct}% já confirmaram. Faltam ${totalGuests - confirmed} respostas.` };
            return { emoji: "👑", title: "100% Confirmados!", desc: "Todos os convidados confirmaram presença! O vosso dia vai ser perfeito." };
          };

          const { emoji, title, desc } = getEngagementLabel(engagementScore);
          const engagementColor = engagementScore === 100 ? "hsl(145 60% 45%)" : engagementScore >= 50 ? "hsl(280 80% 50%)" : "hsl(var(--p))";
          const engagementBg = engagementScore === 100 ? "hsl(145 60% 50%/0.08)" : engagementScore >= 50 ? "hsl(280 80% 50%/0.08)" : "hsl(var(--p)/0.08)";

          // SVG ring progress
          const radius = 36;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference * (1 - engagementScore / 100);

          return (
            <div style={{
              background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: "1px solid hsl(var(--border))",
              borderRadius: "1.75rem",
              padding: "1.75rem 2rem",
              marginBottom: "2.5rem",
              display: "flex",
              alignItems: "center",
              gap: "2rem",
              flexWrap: "wrap"
            }}>
              {/* Ring */}
              <div style={{ position: "relative", width: 90, height: 90, flexShrink: 0 }}>
                <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                  <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="45" cy="45" r={radius}
                    fill="none"
                    stroke={engagementColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)", filter: `drop-shadow(0 0 6px ${engagementColor}40)` }}
                  />
                </svg>
                <div style={{
                  position: "absolute", inset: 0,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                }}>
                  <span style={{ fontSize: "1.1rem", fontWeight: 800, color: engagementColor, lineHeight: 1 }}>{engagementScore}%</span>
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>RSVP</span>
                </div>
              </div>

              {/* Text */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: engagementColor }}>
                    Engagement dos Convidados
                  </span>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "white", background: engagementColor, padding: "0.1rem 0.45rem", borderRadius: "999px" }}>
                    {confirmed}/{totalGuests}
                  </span>
                </div>
                <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  {emoji} {title}
                </h4>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", lineHeight: 1.5 }}>{desc}</p>
              </div>

              {/* Mini milestones */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", flexShrink: 0 }}>
                {[
                  { label: "25%", reached: engagementScore >= 25, color: "hsl(35 80% 50%)" },
                  { label: "50%", reached: engagementScore >= 50, color: "hsl(280 80% 50%)" },
                  { label: "75%", reached: engagementScore >= 75, color: "hsl(340 80% 50%)" },
                  { label: "100%", reached: engagementScore >= 100, color: "hsl(145 60% 45%)" },
                ].map(m => (
                  <div key={m.label} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: "50%",
                      background: m.reached ? m.color : "hsl(var(--border))",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      transition: "background 0.3s ease"
                    }}>
                      {m.reached && <Check size={10} color="white" strokeWidth={3} />}
                    </div>
                    <span style={{ fontSize: "0.72rem", fontWeight: 700, color: m.reached ? "hsl(var(--fg))" : "hsl(var(--fg2)/0.5)" }}>
                      {m.label} confirmados
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Guest management summary */}
        <div className="glass editor-glass-container" style={{ padding: "2.5rem", borderRadius: "2.5rem", border: `1px solid hsl(var(--p)/0.2)`, background: "linear-gradient(135deg, hsl(var(--card)), hsl(var(--bg2)))" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "2rem", flexWrap: "wrap" }}>
            <div className="editor-glass-content" style={{ flex: 1, minWidth: "min(100%, 300px)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "hsl(var(--p))", fontWeight: 800, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "0.75rem" }}>
                <Users size={16} /> Gestão de Presenças
              </div>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "1rem" }}>Organize os seus Convidados</h3>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "1.1rem", lineHeight: 1.6, marginBottom: "2rem" }}>
                Gira a lista de convidados, controle as confirmações de presença (RSVP) e organize a disposição das mesas do seu casamento em um só lugar.
              </p>
              
              <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2.5rem" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: 800 }}>{totalGuests}</div>
                  <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Total</div>
                </div>
                <div style={{ width: 1, height: 40, background: "hsl(var(--border))" }} />
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(145 60% 50%)" }}>{confirmed}</div>
                  <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Confirmados</div>
                </div>
                <div style={{ width: 1, height: 40, background: "hsl(var(--border))" }} />
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(var(--p))" }}>{pending}</div>
                  <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Pendentes</div>
                </div>
              </div>

              <Link href={`/dashboard/${id}/guests`} className="btn btn-primary" style={{ color: "white", padding: "1rem 2.5rem", fontSize: "1rem" }}>
                Abrir Gestão de Convidados <ArrowLeft size={20} style={{ transform: "rotate(180deg)" }} />
              </Link>
            </div>
            
            <div className="hide-mobile" style={{ width: "240px", aspectRatio: "1", borderRadius: "2rem", background: "hsl(var(--p)/0.05)", border: "2px dashed hsl(var(--p)/0.2)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", inset: 0, opacity: 0.1, backgroundImage: `radial-gradient(hsl(var(--p)) 1px, transparent 1px)`, backgroundSize: "20px 20px" }} />
              <div style={{ textAlign: "center", zIndex: 1 }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "hsl(var(--p))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem", boxShadow: "0 20px 40px hsl(var(--p)/0.3)" }}>
                  <Layout size={32} />
                </div>
                <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "hsl(var(--p))" }}>Mapa de Mesas</div>
              </div>
            </div>
          </div>
        </div>

        {/* Seating Progress Tracker Widget */}
        {inv.showSeating && (() => {
          const confirmedGuests = guests.filter(g => g.status === "CONFIRMED");
          const totalConfirmedSeats = confirmedGuests.reduce((acc, g) => acc + g.count, 0);
          const seatedConfirmedSeats = confirmedGuests.filter(g => !!g.tableId).reduce((acc, g) => acc + g.count, 0);
          const seatingPercentage = totalConfirmedSeats > 0 ? Math.round((seatedConfirmedSeats / totalConfirmedSeats) * 100) : 0;

          const getSeatingLabel = (pct: number) => {
            if (totalConfirmedSeats === 0) {
              return {
                emoji: "🍽️",
                title: "Sem Convidados Confirmados",
                desc: "Quando os convidados começarem a confirmar presença, poderá sentá-los nas mesas do copo de água."
              };
            }
            if (pct === 0) {
              return {
                emoji: "🪑",
                title: "Mapa de Mesas Vazio",
                desc: "Nenhum convidado confirmado foi colocado numa mesa ainda. Abra a Gestão de Convidados para começar a organizá-los!"
              };
            }
            if (pct < 100) {
              return {
                emoji: "📋",
                title: "Organização em Curso!",
                desc: `Já sentou ${seatedConfirmedSeats} de ${totalConfirmedSeats} convidados confirmados (${pct}%). Falta organizar lugar para os restantes.`
              };
            }
            return {
              emoji: "👑",
              title: "Todos os Convidados Sentados!",
              desc: "Incrível! Todos os convidados confirmados têm um lugar atribuído na mesa. Tudo pronto para o copo de água."
            };
          };

          const { emoji, title, desc } = getSeatingLabel(seatingPercentage);
          const seatingColor = seatingPercentage === 100 ? "hsl(145 60% 45%)" : seatingPercentage > 0 ? "hsl(280 80% 50%)" : "hsl(var(--p))";
          const radius = 36;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference * (1 - seatingPercentage / 100);

          return (
            <div style={{
              background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: "1px solid hsl(var(--border))",
              borderRadius: "1.75rem",
              padding: "1.75rem 2rem",
              marginTop: "2rem",
              marginBottom: "2.5rem",
              display: "flex",
              alignItems: "center",
              gap: "2rem",
              flexWrap: "wrap"
            }}>
              {/* Ring */}
              <div style={{ position: "relative", width: 90, height: 90, flexShrink: 0 }}>
                <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                  <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="45" cy="45" r={radius}
                    fill="none"
                    stroke={seatingColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)", filter: `drop-shadow(0 0 6px ${seatingColor}40)` }}
                  />
                </svg>
                <div style={{
                  position: "absolute", inset: 0,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                }}>
                  <span style={{ fontSize: "1.1rem", fontWeight: 800, color: seatingColor, lineHeight: 1 }}>{seatingPercentage}%</span>
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>Mesas</span>
                </div>
              </div>

              {/* Text */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: seatingColor }}>
                    Organização das Mesas
                  </span>
                  {totalConfirmedSeats > 0 && (
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "white", background: seatingColor, padding: "0.1rem 0.45rem", borderRadius: "999px" }}>
                      {seatedConfirmedSeats}/{totalConfirmedSeats} sentados
                    </span>
                  )}
                </div>
                <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  {emoji} {title}
                </h4>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", lineHeight: 1.5 }}>{desc}</p>
              </div>

              {/* Action button */}
              <div style={{ flexShrink: 0 }}>
                <Link
                  href={`/dashboard/${id}/guests?tab=tables`}
                  className="btn hover-scale"
                  style={{
                    padding: "0.5rem 1.25rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: "white",
                    background: `linear-gradient(135deg, ${seatingColor}, hsl(var(--p2)))`,
                    border: "none",
                    borderRadius: "999px",
                    boxShadow: `0 4px 12px ${seatingColor}20`,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    textDecoration: "none"
                  }}
                >
                  Organizar Mesas →
                </Link>
              </div>
            </div>
          );
        })()}

        {/* Registry Claim Thermometer Widget */}
        {inv.showRegistry && (() => {
          const registryItems = inv.registryItems || [];
          const totalItems = registryItems.length;
          const claimedCount = registryItems.filter(item => item.claimed).length;
          const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;

          const getRegistryLabel = (pct: number) => {
            if (totalItems === 0) {
              return {
                emoji: "🎁",
                title: "Sem Presentes na Lista",
                desc: "Ainda não adicionou presentes à sua lista. Aceda às Definições para adicionar presentes ou uma conta bancária para os convidados!"
              };
            }
            if (pct === 0) {
              return {
                emoji: "📦",
                title: "Lista Pronta a Receber!",
                desc: `A sua lista tem ${totalItems} presentes configurados. Os convidados já podem começar a escolher as ofertas!`
              };
            }
            if (pct < 100) {
              return {
                emoji: "🏡",
                title: "O Vosso Lar a Ganhar Forma!",
                desc: `Já foram oferecidos ${claimedCount} de ${totalItems} presentes (${pct}%). A vossa nova jornada está a ser preenchida de carinho!`
              };
            }
            return {
              emoji: "👑",
              title: "Lista de Presentes Completa!",
              desc: "Incrível! Todos os presentes da vossa lista de casamento foram oferecidos pelos convidados. Que dia abençoado!"
            };
          };

          const { emoji, title, desc } = getRegistryLabel(claimRate);
          const registryColor = claimRate === 100 ? "hsl(145 60% 45%)" : claimRate > 0 ? "hsl(340 80% 50%)" : "hsl(var(--p))";
          
          return (
            <div style={{
              background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: "1px solid hsl(var(--border))",
              borderRadius: "1.75rem",
              padding: "1.75rem 2rem",
              marginBottom: "2.5rem",
              display: "flex",
              alignItems: "center",
              gap: "2rem",
              flexWrap: "wrap"
            }}>
              {/* Thermometer SVG */}
              <div style={{ position: "relative", width: 60, height: 90, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 60 90" style={{ width: "100%", height: "100%" }}>
                  {/* Outer Thermometer Tube */}
                  <rect x="25" y="10" width="10" height="55" rx="5" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
                  <circle cx="30" cy="70" r="12" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
                  
                  {/* Fill Background */}
                  <rect x="27" y="12" width="6" height="51" rx="3" fill="hsl(var(--border)/0.2)" />
                  <circle cx="30" cy="70" r="10" fill="hsl(var(--border)/0.2)" />

                  {/* Active Fill Level */}
                  {(() => {
                    const fillHeight = (claimRate / 100) * 51;
                    const fillY = 63 - fillHeight;
                    return (
                      <>
                        <circle cx="30" cy="70" r="10" fill={registryColor} style={{ transition: "fill 0.5s ease" }} />
                        {claimRate > 0 && (
                          <rect x="27" y={fillY} width="6" height={fillHeight} rx="3" fill={registryColor} style={{ transition: "all 0.5s ease" }} />
                        )}
                      </>
                    );
                  })()}
                  
                  {/* Heart Topper / Pulse */}
                  <g transform="translate(30, 70)">
                    <path 
                      d="M-3,-1 C-5,-3 -5,-6 -3,-8 C-1,-9 0,-6 0,-6 C0,-6 1,-9 3,-8 C5,-6 5,-3 3,-1 L0,2 Z" 
                      fill="white" 
                      style={{ transform: "scale(0.8)" }}
                    />
                  </g>
                </svg>
                {/* Glow rate overlay */}
                <div style={{ position: "absolute", bottom: -5, fontSize: "0.72rem", fontWeight: 800, color: registryColor }}>
                  {claimRate}%
                </div>
              </div>

              {/* Text info */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: registryColor }}>
                    Termómetro do Lar (Presentes)
                  </span>
                  {totalItems > 0 && (
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "white", background: registryColor, padding: "0.1rem 0.45rem", borderRadius: "999px" }}>
                      {claimedCount}/{totalItems} garantidos
                    </span>
                  )}
                </div>
                <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  {emoji} {title}
                </h4>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", lineHeight: 1.5 }}>{desc}</p>
              </div>

              {/* Action button */}
              <div style={{ flexShrink: 0 }}>
                <Link
                  href={`/dashboard/${id}/settings?tab=Presentes`}
                  className="btn hover-scale"
                  style={{
                    padding: "0.5rem 1.25rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: "white",
                    background: `linear-gradient(135deg, ${registryColor}, hsl(var(--p2)))`,
                    border: "none",
                    borderRadius: "999px",
                    boxShadow: `0 4px 12px ${registryColor}20`,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    textDecoration: "none"
                  }}
                >
                  Ver Presentes →
                </Link>
              </div>
            </div>
          );
        })()}

        {/* Guestbook Engagement Widget */}
        {inv.showGuestbook && (() => {
          const totalMessages = messages.length;
          const pendingMessages = messages.filter(m => !m.approved);
          const pendingCount = pendingMessages.length;
          const hasPending = inv.requireMessageModeration && pendingCount > 0;

          const getGuestbookLabel = () => {
            if (hasPending) {
              return {
                emoji: "⚖️",
                title: "Moderação Pendente",
                desc: `Tem ${pendingCount} ${pendingCount === 1 ? "felicitação pendente" : "felitações pendentes"} para moderação. Aprove-as para que os outros convidados as vejam!`
              };
            }
            if (totalMessages === 0) {
              return {
                emoji: "✉️",
                title: "Mural Sem Mensagens",
                desc: "Ainda não recebeu mensagens dos seus convidados. Partilhe o link do convite para começar a receber felicitações!"
              };
            }
            if (totalMessages < 5) {
              return {
                emoji: "💖",
                title: "Primeiras Mensagens Recebidas!",
                desc: `Já recebeu ${totalMessages} ${totalMessages === 1 ? "felicitação cheia" : "felicitações cheias"} de amor dos seus convidados. Acompanhe a energia do altar!`
              };
            }
            return {
              emoji: "🎉",
              title: "Mural Popular!",
              desc: `Incrível! O vosso mural já conta com ${totalMessages} mensagens de felicitações. O amor está no ar!`
            };
          };

          const { emoji, title, desc } = getGuestbookLabel();
          const widgetColor = hasPending ? "hsl(45 90% 50%)" : totalMessages > 0 ? "hsl(340 80% 50%)" : "hsl(var(--p))";
          
          return (
            <div style={{
              background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: `1px solid ${hasPending ? "hsl(45 90% 50%/0.3)" : "hsl(var(--border))"}`,
              borderRadius: "1.75rem",
              padding: "1.75rem 2rem",
              marginBottom: "2.5rem",
              display: "flex",
              alignItems: "center",
              gap: "2rem",
              flexWrap: "wrap"
            }}>
              {/* Message Bubbles SVG Icon */}
              <div style={{ position: "relative", width: 70, height: 70, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 64 64" style={{ width: "100%", height: "100%", fill: "none", stroke: widgetColor, strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", transition: "stroke 0.3s ease" }}>
                  {/* Left speech bubble */}
                  <path d="M42,20 C42,10 32,10 24,10 C14,10 8,16 8,24 C8,29 11,33 14,35 L12,44 L22,40 C24,40 24,40 25,40" />
                  {/* Right speech bubble */}
                  <path d="M22,34 C22,42 30,44 38,44 C46,44 52,40 54,34 C55,31 56,29 56,26 C56,18 48,18 42,18" fill="none" strokeWidth="3" />
                  
                  {/* Heart in bubble */}
                  <path d="M38,27 C36,25 36,22 38,20 C40,19 41,21 41,21 C41,21 42,19 44,20 C46,22 46,25 44,27 L41,30 Z" fill={widgetColor} stroke="none" />
                </svg>
                {/* Glow count badge */}
                <div style={{ position: "absolute", bottom: -2, right: -2, background: widgetColor, color: "white", borderRadius: "999px", padding: "0.15rem 0.5rem", fontSize: "0.68rem", fontWeight: 800, border: "2px solid hsl(var(--card))", transition: "background 0.3s ease" }}>
                  {totalMessages}
                </div>
              </div>

              {/* Text info */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: widgetColor }}>
                    Mural de Felicitações
                  </span>
                  {hasPending && (
                    <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "white", background: "hsl(45 90% 45%)", padding: "0.08rem 0.45rem", borderRadius: "999px", textTransform: "uppercase" }}>
                      Moderação necessária
                    </span>
                  )}
                </div>
                <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  {emoji} {title}
                </h4>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", lineHeight: 1.5 }}>{desc}</p>
              </div>

              {/* Action button */}
              <div style={{ flexShrink: 0 }}>
                <Link
                  href={`/dashboard/${id}/messages`}
                  className="btn hover-scale"
                  style={{
                    padding: "0.5rem 1.25rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: "white",
                    background: `linear-gradient(135deg, ${widgetColor}, hsl(var(--p2)))`,
                    border: "none",
                    borderRadius: "999px",
                    boxShadow: `0 4px 12px ${widgetColor}20`,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    textDecoration: "none"
                  }}
                >
                  Ver Mural →
                </Link>
              </div>
            </div>
          );
        })()}

        {showCreatedModal && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
            <div className="glass modal-container anim-scale" style={{ maxWidth: 500, width: "100%", padding: "2.5rem", textAlign: "center", border: "1px solid hsl(var(--p)/0.2)", position: "relative" }}>
              <button 
                onClick={() => setShowCreatedModal(false)} 
                style={{ position: "absolute", top: "1.25rem", right: "1.25rem", background: "none", border: "none", color: "hsl(var(--fg2))", cursor: "pointer", padding: "0.25rem" }}
              >
                <X size={20} />
              </button>
              <div style={{ width: 70, height: 70, borderRadius: "50%", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
                <Heart fill="hsl(var(--p))" color="hsl(var(--p))" size={32} className="beat-animation" />
              </div>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "1rem", color: "hsl(var(--fg))" }}>
                Convite Criado com Sucesso! 🎉
              </h2>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "2rem" }}>
                O vosso convite de casamento digital foi criado com as configurações padrão! Pode personalizar os textos, cores, imagens, músicas, história, mural e todas as outras opções agora mesmo nas configurações do convite.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <Link 
                  href={`/dashboard/${id}/settings`}
                  onClick={() => setShowCreatedModal(false)}
                  className="btn btn-primary" 
                  style={{ color: "white", padding: "0.9rem", fontSize: "0.95rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                >
                  <Settings size={18} /> Personalizar Convite
                </Link>
                <button 
                  onClick={() => setShowCreatedModal(false)} 
                  className="btn btn-ghost" 
                  style={{ padding: "0.9rem", fontSize: "0.95rem" }}
                >
                  Ir para o Painel
                </button>
              </div>
            </div>
          </div>
        )}
        {showShareModal && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
            <div className="glass modal-container anim-scale" style={{ maxWidth: 500, width: "100%", padding: "2rem", border: "1px solid hsl(var(--p)/0.2)", position: "relative", borderRadius: "1.5rem" }}>
              <button 
                onClick={() => {
                  setShowShareModal(false);
                  setCopiedText(false);
                  setCopiedLink(false);
                }} 
                style={{ position: "absolute", top: "1.25rem", right: "1.25rem", background: "none", border: "none", color: "hsl(var(--fg2))", cursor: "pointer", padding: "0.25rem" }}
              >
                <X size={20} />
              </button>
              
              <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "hsl(var(--p))", letterSpacing: "0.1em", display: "block", marginBottom: "0.25rem" }}>
                  Partilhar Conquista 🌟
                </span>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                  O vosso convite brilha!
                </h3>
              </div>

              {/* Elegant E-Card Mockup Preview */}
              <div style={{
                background: "linear-gradient(135deg, hsl(340 70% 60%), hsl(280 80% 50%))",
                padding: "2px",
                borderRadius: "1.25rem",
                boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                marginBottom: "1.5rem"
              }}>
                <div style={{
                  background: "hsl(var(--card))",
                  borderRadius: "1.2rem",
                  padding: "1.5rem 1rem",
                  textAlign: "center",
                  backgroundImage: `radial-gradient(hsl(var(--p)/0.03) 1px, transparent 1px)`,
                  backgroundSize: "16px 16px",
                  position: "relative",
                  overflow: "hidden"
                }}>
                  <div style={{ position: "absolute", inset: 0, border: "1px solid hsl(var(--p)/0.1)", margin: "0.5rem", borderRadius: "0.85rem", pointerEvents: "none" }} />
                  
                  <Heart fill="hsl(340 80% 55%)" color="hsl(340 80% 55%)" size={24} style={{ margin: "0 auto 0.75rem", animation: "pulse 2s infinite" }} />
                  
                  <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", fontWeight: 700, margin: "0 0 0.5rem", color: "hsl(var(--fg))" }}>
                    {inv?.brideName} & {inv?.groomName}
                  </h4>
                  
                  <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "hsl(var(--fg2))", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>
                    Convite Oficial do Casamento
                  </div>
                  
                  <div style={{ 
                    display: "inline-flex", 
                    alignItems: "center", 
                    gap: "0.3rem", 
                    fontSize: "0.8rem", 
                    fontWeight: 700, 
                    color: "white", 
                    background: "linear-gradient(135deg, hsl(340 80% 50%), hsl(280 80% 50%))",
                    padding: "0.3rem 0.85rem", 
                    borderRadius: "999px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.06)"
                  }}>
                    {levelTitle}
                  </div>
                  
                  <div style={{ fontSize: "0.7rem", color: "hsl(var(--fg2))", marginTop: "0.75rem" }}>
                    Criado com amor na <strong>Vitana</strong>
                  </div>
                </div>
              </div>

              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", textAlign: "center", lineHeight: 1.5, marginBottom: "1.5rem" }}>
                Partilhe esta conquista com a família, padrinhos ou nas suas redes sociais para celebrar cada passo da organização do vosso grande dia!
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {/* Copy Text Button */}
                <button
                  onClick={() => {
                    const shareText = `*O nosso convite de casamento digital oficial está a ficar incrível!* 💍✨\nAtingimos o nível *${levelTitle.split(' ')[0]} ${levelTitle.split(' ').slice(1).join(' ')}* no Centro de Excelência da Vitana! \n\nVenham ver como está a ficar maravilhoso e confirmem a vossa presença aqui: ${window.location.origin}/invite/${id}`;
                    navigator.clipboard.writeText(shareText);
                    setCopiedText(true);
                    setCopiedLink(false);
                    setTimeout(() => setCopiedText(false), 2500);
                  }}
                  className="btn btn-primary"
                  style={{ color: "white", padding: "0.8rem", fontSize: "0.9rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                >
                  <Copy size={16} /> {copiedText ? "Mensagem Copiada! ✓" : "Copiar Mensagem Festiva"}
                </button>

                {/* Copy Invite Link */}
                <button
                  onClick={() => {
                    const inviteUrl = `${window.location.origin}/invite/${id}`;
                    navigator.clipboard.writeText(inviteUrl);
                    setCopiedLink(true);
                    setCopiedText(false);
                    setTimeout(() => setCopiedLink(false), 2500);
                  }}
                  className="btn btn-ghost"
                  style={{ padding: "0.8rem", fontSize: "0.9rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", border: "1px solid hsl(var(--border))" }}
                >
                  <ExternalLink size={16} /> {copiedLink ? "Link Copiado! ✓" : "Copiar Link do Convite"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic confirmation modal */}
        {confirmModal && confirmModal.show && (
          <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
            <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
              <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
                <AlertTriangle size={24} color="hsl(0 80% 60%)" />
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
    </>
  );
}

interface ConfettiParticle {
  x: number;
  y: number;
  size: number;
  color: string;
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
  shape: "circle" | "square" | "triangle";
}

function ConfettiCelebration({ active }: { active: boolean }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (canvas) {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
      }
    };
    window.addEventListener("resize", handleResize);

    const colors = [
      "#FF1493", // Deep Pink
      "#FF69B4", // Hot Pink
      "#FFB6C1", // Light Pink
      "#9370DB", // Medium Purple
      "#8A2BE2", // Blue Violet
      "#DA70D6", // Orchid
      "#FFD700", // Gold
      "#FF4500", // Orange Red
      "#00FA9A", // Medium Spring Green
    ];

    const particles: ConfettiParticle[] = [];

    // Create particles
    const createParticle = (side: "left" | "right" | "center"): ConfettiParticle => {
      let x = width / 2;
      let speedX = (Math.random() - 0.5) * 15;
      
      if (side === "left") {
        x = 0;
        speedX = Math.random() * 15 + 5;
      } else if (side === "right") {
        x = width;
        speedX = -(Math.random() * 15 + 5);
      }

      return {
        x,
        y: side === "center" ? height + 20 : height - Math.random() * 100,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX,
        speedY: -(Math.random() * 15 + 15),
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 5,
        shape: ["circle", "square", "triangle"][Math.floor(Math.random() * 3)] as any,
      };
    };

    // Initialize initial blast
    for (let i = 0; i < 70; i++) {
      particles.push(createParticle("left"));
      particles.push(createParticle("right"));
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Randomly spawn more from the bottom center sometimes
      if (particles.length < 250 && Math.random() < 0.3) {
        particles.push(createParticle("center"));
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Apply gravity and drag
        p.speedY += 0.25; // gravity
        p.speedX *= 0.98; // drag
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        // Draw particle
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        if (p.shape === "circle") {
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        } else if (p.shape === "triangle") {
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, p.size / 2);
          ctx.lineTo(-p.size / 2, p.size / 2);
        } else {
          ctx.rect(-p.size / 2, -p.size / 2, p.size, p.size);
        }
        ctx.fill();
        ctx.restore();

        // Remove out-of-bounds particles
        if (p.y > height + 20 || p.x < -20 || p.x > width + 20) {
          particles.splice(i, 1);
        }
      }

      if (particles.length > 0) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9999,
        width: "100vw",
        height: "100vh",
      }}
    />
  );
}
