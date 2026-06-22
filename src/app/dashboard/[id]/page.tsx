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
  type Invitation, type Guest,
  getMessages, type Message
} from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import PaymentStatusBanner from "@/components/dashboard/PaymentStatusBanner";
import { useToast } from "@/components/ui/Toast";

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
  const { success, error } = useToast();

  const [inv, setInv] = useState<Invitation | null>(null);

  const isReadOnly = (() => {
    if (!inv?.eventDate) return false;
    const eventDate = new Date(inv.eventDate);
    if (isNaN(eventDate.getTime())) return false;
    const daysUntilEvent = (eventDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return daysUntilEvent < 60;
  })();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCount, setNewCount] = useState(1);
  const [showCreatedModal, setShowCreatedModal] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);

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

  // ── Guest Engagement Score ──────────────────────────────────────────
  const engagementScore = totalGuests > 0
    ? Math.round((confirmed / totalGuests) * 100)
    : 0;




  const togglePublish = async () => {
    if (!inv) return;
    if (isReadOnly) {
      error("Não é permitido alterar a publicação do convite quando faltam menos de 60 dias para o evento.");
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

    // Client-side limit validation
    const currentTotal = guests.reduce((sum, g) => sum + g.count, 0);
    const guestLimit = inv?.tier === "tier1" ? 100 : inv?.tier === "tier2" ? 250 : Infinity;
    const requestedCount = Number(newCount) || 1;

    if (currentTotal + requestedCount > guestLimit) {
      const tierName = inv?.tier === "tier1" ? "Básico" : "Standard";
      setConfirmModal({
        show: true,
        title: "Limite de Convidados Atingido 💳",
        description: `O seu plano ${tierName} tem um limite de ${guestLimit} convidados. Tem atualmente ${currentTotal} adicionados, e tentar adicionar mais ${requestedCount} excede este limite. Gostaria de fazer o upgrade do seu plano para adicionar mais convidados?`,
        confirmText: "Fazer Upgrade",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }

    const g: any = { 
      invitationId: id as string, 
      name: newName, 
      count: newCount, 
      status: "PENDING" 
    };
    try {
      const saved = await saveGuest(g);
      if (saved) {
        setGuests(prev => [...prev, saved]);
        setNewName(""); setNewCount(1); setShowForm(false);
        success("Convidado adicionado!");
      }
    } catch (err: any) {
      error(err.message || "Erro ao adicionar convidado.");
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
        /* ── Planning Progress Enhancements ── */
        .progress-card {
          background: hsl(var(--card2)/0.3);
          border: 1px solid hsl(var(--border)/0.5);
          border-radius: 1.5rem;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          justify-content: space-between;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          overflow: hidden;
        }
        .progress-card:hover {
          transform: translateY(-4px) scale(1.01);
          border-color: var(--theme-hover-border);
          box-shadow: 0 20px 40px -15px var(--theme-hover-shadow);
          background: hsl(var(--card2)/0.55);
        }
        @keyframes glow-pulse {
          0%, 100% { filter: drop-shadow(0 0 2px var(--pulse-color)); }
          50% { filter: drop-shadow(0 0 8px var(--pulse-color)); }
        }
        .glow-active {
          animation: glow-pulse 3s infinite ease-in-out;
        }
        .milestone-item {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.72rem;
          padding: 0.3rem 0.6rem;
          border-radius: 0.75rem;
          background: hsl(var(--card));
          border: 1px solid hsl(var(--border));
          transition: all 0.2s ease;
        }
        .milestone-item.reached {
          background: var(--ms-bg);
          border-color: var(--ms-border);
          color: var(--ms-text);
          box-shadow: 0 4px 12px var(--ms-shadow);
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
        <PaymentStatusBanner inv={inv} id={id as string} />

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
              Tema: <span style={{ color: "hsl(var(--p))" }}>{tmpl.name}</span>
            </Link>
          </div>
        </div>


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

        {/* Planning Progress Combined Section */}
        {(() => {
          // 1. RSVP calculations
          const getEngagementLabel = (pct: number) => {
            if (totalGuests === 0) return { emoji: "💌", title: "Aguarda RSVPs", desc: "Partilhe o link do convite para começar a receber confirmações." };
            if (pct === 0) return { emoji: "📬", title: "Convites Enviados", desc: "Os convidados receberam o link. Aguardamos as primeiras respostas!" };
            if (pct < 25) return { emoji: "🌱", title: "A Crescer!", desc: `${confirmed} de ${totalGuests} confirmados.` };
            if (pct < 50) return { emoji: "🔥", title: "A Aumentar!", desc: `Já confirmaram ${pct}% dos convidados.` };
            if (pct < 75) return { emoji: "💪", title: "Mais de Metade!", desc: `${confirmed} confirmados de ${totalGuests}!` };
            if (pct < 100) return { emoji: "🎉", title: "Quase Completo!", desc: `Incrível! Faltam ${totalGuests - confirmed} respostas.` };
            return { emoji: "👑", title: "100% Confirmados!", desc: "Todos os convidados confirmaram presença!" };
          };
          const { emoji: rsvpEmoji, title: rsvpTitle, desc: rsvpDesc } = getEngagementLabel(engagementScore);
          const engagementColor = engagementScore === 100 ? "hsl(145 60% 45%)" : engagementScore >= 50 ? "hsl(280 80% 50%)" : "hsl(var(--p))";
          
          // RSVP Circle Progress SVG math
          const radius = 36;
          const circumference = 2 * Math.PI * radius;
          const rsvpDashOffset = circumference * (1 - engagementScore / 100);

          // 2. Seating calculations (if shown)
          const confirmedGuests = guests.filter(g => g.status === "CONFIRMED");
          const totalConfirmedSeats = confirmedGuests.reduce((acc, g) => acc + g.count, 0);
          const seatedConfirmedSeats = confirmedGuests.filter(g => !!g.tableId).reduce((acc, g) => acc + g.count, 0);
          const seatingPercentage = totalConfirmedSeats > 0 ? Math.round((seatedConfirmedSeats / totalConfirmedSeats) * 100) : 0;
          const getSeatingLabel = (pct: number) => {
            if (totalConfirmedSeats === 0) return { emoji: "🍽️", title: "Sem Confirmados", desc: "Aguarde confirmações para sentar convidados." };
            if (pct === 0) return { emoji: "🪑", title: "Mesas Vazias", desc: "Nenhum convidado colocado numa mesa ainda." };
            if (pct < 100) return { emoji: "📋", title: "Em Curso!", desc: `Sentou ${seatedConfirmedSeats} de ${totalConfirmedSeats} convidados.` };
            return { emoji: "👑", title: "Concluído!", desc: "Todos os confirmados têm mesa atribuída!" };
          };
          const { emoji: seatingEmoji, title: seatingTitle, desc: seatingDesc } = getSeatingLabel(seatingPercentage);
          const seatingColor = seatingPercentage === 100 ? "hsl(145 60% 45%)" : seatingPercentage > 0 ? "hsl(280 80% 50%)" : "hsl(var(--p))";
          const seatingDashOffset = circumference * (1 - seatingPercentage / 100);

          // 3. Registry calculations (if shown)
          const registryItems = inv.registryItems || [];
          const totalItems = registryItems.length;
          const claimedCount = registryItems.filter(item => item.claimed).length;
          const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;
          const getRegistryLabel = (pct: number) => {
            if (totalItems === 0) return { emoji: "🎁", title: "Lista Vazia", desc: "Adicione presentes nas Definições do convite." };
            if (pct === 0) return { emoji: "📦", title: "Lista Pronta", desc: `A sua lista tem ${totalItems} presentes configurados.` };
            if (pct < 100) return { emoji: "🏡", title: "Em Progresso", desc: `Garantidos ${claimedCount} de ${totalItems} presentes.` };
            return { emoji: "👑", title: "Lista Completa!", desc: "Todos os presentes foram oferecidos!" };
          };
          const { emoji: registryEmoji, title: registryTitle, desc: registryDesc } = getRegistryLabel(claimRate);
          const registryColor = claimRate === 100 ? "hsl(145 60% 45%)" : claimRate > 0 ? "hsl(340 80% 50%)" : "hsl(var(--p))";

          return (
            <div style={{
              background: "linear-gradient(135deg, hsl(var(--card)/0.8), hsl(var(--bg2)/0.8))",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: "1px solid hsl(var(--border))",
              borderRadius: "2rem",
              padding: "2rem",
              marginBottom: "2.5rem",
              position: "relative",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.15)"
            }}>
              {/* Soft decorative ambient glow circles inside */}
              <div style={{ position: "absolute", width: 120, height: 120, borderRadius: "50%", background: "hsl(var(--p))", opacity: 0.05, top: -20, right: 40, filter: "blur(40px)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", width: 150, height: 150, borderRadius: "50%", background: "hsl(var(--s))", opacity: 0.05, bottom: -40, left: 20, filter: "blur(50px)", pointerEvents: "none" }} />

              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid hsl(var(--border)/0.5)", paddingBottom: "1.25rem", marginBottom: "1.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <Sparkles size={20} style={{ color: "hsl(var(--p))", animation: "pulse 2s infinite" }} />
                  <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700, margin: 0 }}>
                    Progresso do Planeamento
                  </h3>
                </div>
                <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>
                  Acompanhe os preparativos do vosso dia
                </div>
              </div>

              {/* Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: "1.5rem", width: "100%" }}>
                {/* 1. RSVP Card */}
                <div 
                  className="progress-card"
                  style={{
                    "--theme-hover-border": `${engagementColor}40`,
                    "--theme-hover-shadow": `${engagementColor}25`
                  } as React.CSSProperties}
                >
                  <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
                    {/* Ring */}
                    <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
                      <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                        <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                        <circle
                          cx="45" cy="45" r={radius}
                          fill="none"
                          stroke={engagementColor}
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          strokeDashoffset={rsvpDashOffset}
                          style={{
                            transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
                            "--pulse-color": `${engagementColor}40`
                          } as React.CSSProperties}
                          className="glow-active"
                        />
                      </svg>
                      <div style={{
                        position: "absolute", inset: 0,
                        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                      }}>
                        <span style={{ fontSize: "1rem", fontWeight: 800, color: engagementColor, lineHeight: 1 }}>{engagementScore}%</span>
                        <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>RSVP</span>
                      </div>
                    </div>

                    {/* Text */}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.3rem" }}>
                        <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                          RSVP
                        </span>
                        <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${engagementColor}15`, color: engagementColor, fontWeight: 700 }}>
                          {confirmed}/{totalGuests}
                        </span>
                      </div>
                      <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.25rem 0" }}>
                        {rsvpEmoji} {rsvpTitle}
                      </h4>
                      <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", lineHeight: 1.45, margin: 0 }}>
                        {rsvpDesc}
                      </p>
                    </div>
                  </div>

                  {/* Milestones bar */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto" }}>
                    {[
                      { label: "25%", reached: engagementScore >= 25, color: "hsl(35 80% 50%)", bg: "hsl(35 80% 50%/0.08)", border: "hsl(35 80% 50%/0.2)" },
                      { label: "50%", reached: engagementScore >= 50, color: "hsl(280 80% 50%)", bg: "hsl(280 80% 50%/0.08)", border: "hsl(280 80% 50%/0.2)" },
                      { label: "75%", reached: engagementScore >= 75, color: "hsl(340 80% 50%)", bg: "hsl(340 80% 50%/0.08)", border: "hsl(340 80% 50%/0.2)" },
                      { label: "100%", reached: engagementScore >= 100, color: "hsl(145 60% 45%)", bg: "hsl(145 60% 45%/0.08)", border: "hsl(145 60% 45%/0.2)" },
                    ].map(m => (
                      <div 
                        key={m.label} 
                        className={`milestone-item ${m.reached ? 'reached' : ''}`}
                        style={{
                          "--ms-bg": m.bg,
                          "--ms-border": m.border,
                          "--ms-text": m.color,
                          "--ms-shadow": `${m.color}15`
                        } as React.CSSProperties}
                      >
                        <div style={{
                          width: 10, height: 10, borderRadius: "50%",
                          background: m.reached ? m.color : "hsl(var(--border))",
                          display: "flex", alignItems: "center", justifyContent: "center"
                        }}>
                          {m.reached && <Check size={6} color="white" strokeWidth={5} />}
                        </div>
                        <span style={{ fontWeight: 700 }}>
                          {m.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Seating Card */}
                {inv.showSeating && (
                  <div 
                    className="progress-card"
                    style={{
                      "--theme-hover-border": `${seatingColor}40`,
                      "--theme-hover-shadow": `${seatingColor}25`
                    } as React.CSSProperties}
                  >
                    <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
                      {/* Ring */}
                      <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
                        <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                          <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                          <circle
                            cx="45" cy="45" r={radius}
                            fill="none"
                            stroke={seatingColor}
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={seatingDashOffset}
                            style={{
                              transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
                              "--pulse-color": `${seatingColor}40`
                            } as React.CSSProperties}
                            className="glow-active"
                          />
                        </svg>
                        <div style={{
                          position: "absolute", inset: 0,
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                        }}>
                          <span style={{ fontSize: "1rem", fontWeight: 800, color: seatingColor, lineHeight: 1 }}>{seatingPercentage}%</span>
                          <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>Mesas</span>
                        </div>
                      </div>

                      {/* Text */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.3rem" }}>
                          <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                            Mesas
                          </span>
                          <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${seatingColor}15`, color: seatingColor, fontWeight: 700 }}>
                            {seatedConfirmedSeats}/{totalConfirmedSeats} sentados
                          </span>
                        </div>
                        <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.25rem 0" }}>
                          {seatingEmoji} {seatingTitle}
                        </h4>
                        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", lineHeight: 1.45, margin: 0 }}>
                          {seatingDesc}
                        </p>
                      </div>
                    </div>

                    {/* Action button */}
                    <div style={{ borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto", display: "flex", justifyContent: "flex-end" }}>
                      <Link
                        href={`/dashboard/${id}/guests?tab=tables`}
                        className="btn hover-scale"
                        style={{
                          padding: "0.45rem 1.1rem",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "white",
                          background: `linear-gradient(135deg, ${seatingColor}, hsl(var(--p2)))`,
                          border: "none",
                          borderRadius: "999px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          textDecoration: "none",
                          boxShadow: `0 4px 14px ${seatingColor}30`
                        }}
                      >
                        Organizar Mesas →
                      </Link>
                    </div>
                  </div>
                )}

                {/* 3. Registry Card */}
                {inv.showRegistry && (
                  <div 
                    className="progress-card"
                    style={{
                      "--theme-hover-border": `${registryColor}40`,
                      "--theme-hover-shadow": `${registryColor}25`
                    } as React.CSSProperties}
                  >
                    <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
                      {/* Thermometer SVG */}
                      <div style={{ position: "relative", width: 45, height: 75, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <svg viewBox="0 0 60 90" style={{ width: "100%", height: "100%" }}>
                          <rect x="25" y="10" width="10" height="55" rx="5" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
                          <circle cx="30" cy="70" r="12" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
                          <rect x="27" y="12" width="6" height="51" rx="3" fill="hsl(var(--border)/0.2)" />
                          <circle cx="30" cy="70" r="10" fill="hsl(var(--border)/0.2)" />
                          {(() => {
                            const fillHeight = (claimRate / 100) * 51;
                            const fillY = 63 - fillHeight;
                            return (
                              <>
                                <circle cx="30" cy="70" r="10" fill={registryColor} />
                                {claimRate > 0 && (
                                  <rect
                                    x="27"
                                    y={fillY}
                                    width="6"
                                    height={fillHeight}
                                    rx="3"
                                    fill={registryColor}
                                    className="thermometer-level"
                                  />
                                )}
                              </>
                            );
                          })()}
                          <g transform="translate(30, 70)">
                            <path 
                              d="M-3,-1 C-5,-3 -5,-6 -3,-8 C-1,-9 0,-6 0,-6 C0,-6 1,-9 3,-8 C5,-6 5,-3 3,-1 L0,2 Z" 
                              fill="white" 
                              style={{ transform: "scale(0.8)" }}
                            />
                          </g>
                        </svg>
                        <div style={{ position: "absolute", bottom: -8, fontSize: "0.68rem", fontWeight: 800, color: registryColor }}>
                          {claimRate}%
                        </div>
                      </div>

                      {/* Text */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.3rem" }}>
                          <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                            Presentes
                          </span>
                          <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${registryColor}15`, color: registryColor, fontWeight: 700 }}>
                            {claimedCount}/{totalItems} garantidos
                          </span>
                        </div>
                        <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.25rem 0" }}>
                          {registryEmoji} {registryTitle}
                        </h4>
                        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", lineHeight: 1.45, margin: 0 }}>
                          {registryDesc}
                        </p>
                      </div>
                    </div>

                    {/* Action button */}
                    <div style={{ borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto", display: "flex", justifyContent: "flex-end" }}>
                      <Link
                        href={`/dashboard/${id}/settings?tab=Presentes`}
                        className="btn hover-scale"
                        style={{
                          padding: "0.45rem 1.1rem",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "white",
                          background: `linear-gradient(135deg, ${registryColor}, hsl(var(--p2)))`,
                          border: "none",
                          borderRadius: "999px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          textDecoration: "none",
                          boxShadow: `0 4px 14px ${registryColor}30`
                        }}
                      >
                        Ver Presentes →
                      </Link>
                    </div>
                  </div>
                )}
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
        ) }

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


