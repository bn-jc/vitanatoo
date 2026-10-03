"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Heart, ExternalLink, Settings, Loader2, Users, BookOpen, ArrowLeft, User } from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests, getMessages,
  type Invitation, type Guest, type Message
} from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";
import DashboardHero from "@/components/dashboard/overview/DashboardHero";
import CountdownCard from "@/components/dashboard/overview/CountdownCard";
import QuickLinksCard from "@/components/dashboard/overview/QuickLinksCard";
import PlanningProgress from "@/components/dashboard/overview/PlanningProgress";
import RecentActivity from "@/components/dashboard/overview/RecentActivity";
import InvitationCreatedModal from "@/components/dashboard/overview/InvitationCreatedModal";
import { formatCoupleNames } from "@/lib/couple-names";

export default function InvitationDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  // The wizard lands here with ?created=true; read it once at mount.
  const [showCreatedModal, setShowCreatedModal] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("created") === "true"
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const { error } = useToast();

  const handleShare = async () => {
    const inviteUrl = `${window.location.origin}${invitePreviewPath(inv ?? {})}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Convite de Casamento — ${formatCoupleNames(inv?.groomName, inv?.brideName, inv?.nameOrder, "bride-first")}`,
          text: `Vejam o nosso convite de casamento:`,
          url: inviteUrl,
        });
        return;
      } catch {
        // User dismissed share sheet — fall through to clipboard
      }
    }
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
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

  if (loading || !inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  const tmpl = getTemplate(inv.templateId || "onyx");
  const totalGuests = guests.reduce((a, g) => a + g.count, 0);
  const confirmed = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);
  const pending = guests.filter(g => g.status === "PENDING").reduce((a, g) => a + g.count, 0);
  const declined = guests.filter(g => g.status === "DECLINED").reduce((a, g) => a + g.count, 0);

  const heroStats = [
    { label: "Total", value: totalGuests, color: "hsl(var(--fg))", filter: "ALL" },
    { label: "Confirmados", value: confirmed, color: "hsl(145 60% 50%)", filter: "CONFIRMED" },
    { label: "Pendentes", value: pending, color: "hsl(45 90% 55%)", filter: "PENDING" },
    { label: "Recusados", value: declined, color: "hsl(0 80% 60%)", filter: "DECLINED" },
  ];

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
        const saved = await saveInvitation(updated);
        if (!saved) {
          error(isPublished ? "Não foi possível passar o convite a rascunho." : "Não foi possível publicar o convite.");
          return;
        }
        setInv(updated);
      }
    });
  };

  return (
    <>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          {/* On phones the back button is just the arrow (like the guest
              tabs' header), and minWidth: 0 / flexShrink: 0 keep the action
              buttons on screen instead of pushing them past the viewport. */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", minWidth: 0 }}>
            <Link href="/dashboard" className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }} aria-label="Voltar aos Convites">
              <ArrowLeft size={15} /> <span className="hide-mobile">Voltar aos Convites</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile">
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}</span>
            </Link>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexShrink: 0 }}>
            <ThemeToggle />
            <Link href="/dashboard/profile" className="btn btn-ghost" style={{ padding: "0.5rem 0.75rem", fontSize: "0.875rem" }} title="Conta e terminar sessão" aria-label="Conta e terminar sessão">
              <User size={15} />
            </Link>
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
              onClick={togglePublish}>
              {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main">
        <DashboardHero inv={inv} tmpl={tmpl} id={id as string} stats={heroStats} onShare={handleShare} copiedLink={copiedLink} />

        <div className="dash-overview-grid">
          <div className="dash-overview-main">
            <PlanningProgress inv={inv} guests={guests} id={id as string} />
            <RecentActivity
              guests={guests}
              messages={messages}
              requireMessageModeration={inv.requireMessageModeration}
              muralHref={inv.showGuestbook ? `/dashboard/${id}/messages` : undefined}
            />
          </div>

          <aside className="dash-overview-aside">
            {inv.showCountdown && inv.eventDate && <CountdownCard eventDate={inv.eventDate} />}
            {/* Desktop only: on mobile the bottom nav carries the same links. */}
            <QuickLinksCard id={id as string} className="hide-mobile" />
          </aside>
        </div>

        {showCreatedModal && (
          <InvitationCreatedModal id={id as string} onClose={() => setShowCreatedModal(false)} />
        )}

        <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        <Link href={`/dashboard/${id}/guests`} className="bottom-nav-item">
          <Users size={20} />
          <span>Convidados</span>
        </Link>
        <Link href={`/dashboard/${id}/messages`} className="bottom-nav-item">
          <BookOpen size={20} />
          <span>Mural</span>
        </Link>
        <Link href={`/dashboard/${id}/settings`} className="bottom-nav-item">
          <Settings size={20} />
          <span>Editar</span>
        </Link>
        <button
          className="bottom-nav-item"
          onClick={() => window.open(invitePreviewPath(inv), "_blank")}
          aria-label="Ver convite"
        >
          <ExternalLink size={20} />
          <span>Ver</span>
        </button>
      </nav>
    </>
  );
}
