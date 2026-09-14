"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Heart, ExternalLink, Settings, Loader2, Users, BookOpen } from "lucide-react";
import {
  getInvitation, getInvitations, saveInvitation, getGuests, getMessages,
  type Invitation, type Guest, type Message
} from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getCurrentUser } from "@/lib/users";
import { formatDateBeautifully } from "@/lib/date-utils";
import ThemeToggle from "@/components/ui/ThemeToggle";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import DashboardHero from "@/components/dashboard/overview/DashboardHero";
import CoupleShowcase from "@/components/dashboard/overview/CoupleShowcase";
import CountdownCard from "@/components/dashboard/overview/CountdownCard";
import QuickLinksCard from "@/components/dashboard/overview/QuickLinksCard";
import PlanningProgress from "@/components/dashboard/overview/PlanningProgress";
import GuestManagementCard from "@/components/dashboard/overview/GuestManagementCard";
import GuestbookWidget from "@/components/dashboard/overview/GuestbookWidget";
import InvitationCreatedModal from "@/components/dashboard/overview/InvitationCreatedModal";

export default function InvitationDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreatedModal, setShowCreatedModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [allInvitations, setAllInvitations] = useState<Invitation[]>([]);

  const handleShare = async () => {
    const inviteUrl = `${window.location.origin}/${inv?.slug}/preview`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Convite de Casamento — ${inv?.brideName} & ${inv?.groomName}`,
          text: `Estão convidados para o nosso casamento! Confirme a presença aqui:`,
          url: inviteUrl,
        });
        return;
      } catch (e) {
        // User dismissed share sheet — fall through to clipboard
      }
    }
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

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
      if (!id) return;
      const data = await getInvitation(id as string);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }
      setInv(data);
      const guestsData = await getGuests(id as string);
      setGuests(guestsData);
      const messagesData = await getMessages(id as string);
      setMessages(messagesData);
      const invs = await getInvitations();
      setAllInvitations(invs);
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
        await saveInvitation(updated);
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
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href="/dashboard" className="brand hide-mobile">
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
            {allInvitations.length > 1 && (
              <select
                className="input"
                style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem", width: "auto" }}
                value={id as string}
                onChange={e => router.push(`/dashboard/${e.target.value}`)}
                aria-label="Trocar de convite"
              >
                {allInvitations.map(other => (
                  <option key={other.id} value={other.id}>
                    {other.brideName} & {other.groomName} — {formatDateBeautifully(other.eventDate)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/${inv.slug}/preview`, "_blank")}>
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

      <main className="dash-main">
        <DashboardHero inv={inv} tmpl={tmpl} id={id as string} stats={heroStats} onShare={handleShare} copiedLink={copiedLink} />

        <div className="dash-overview-grid">
          <div className="dash-overview-main">
            <PlanningProgress inv={inv} guests={guests} id={id as string} />
            <GuestManagementCard id={id as string} guests={guests} totalGuests={totalGuests} confirmed={confirmed} pending={pending} />
            {inv.showGuestbook && <GuestbookWidget inv={inv} id={id as string} messages={messages} />}
          </div>

          <aside className="dash-overview-aside">
            <CoupleShowcase inv={inv} />
            {inv.showCountdown && inv.eventDate && <CountdownCard eventDate={inv.eventDate} />}
            <QuickLinksCard id={id as string} />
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
          onClick={() => window.open(`/${inv.slug}/preview`, "_blank")}
          aria-label="Ver convite"
        >
          <ExternalLink size={20} />
          <span>Ver</span>
        </button>
      </nav>
    </>
  );
}
