"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Loader2, AlertTriangle } from "lucide-react";
import {
  getInvitation, saveInvitation, getGuests,
  type Invitation, type Guest,
  getMessages, type Message
} from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getCurrentUser } from "@/lib/users";
import PaymentStatusBanner from "@/components/dashboard/PaymentStatusBanner";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import GuestStatsRow from "@/components/dashboard/GuestStatsRow";
import InvitationHeroBanner from "@/components/dashboard/InvitationHeroBanner";
import CoupleCards from "@/components/dashboard/CoupleCards";
import PlanningProgressSection from "@/components/dashboard/PlanningProgressSection";
import GuestManagementPromoCard from "@/components/dashboard/GuestManagementPromoCard";
import GuestbookWidget from "@/components/dashboard/GuestbookWidget";
import InvitationCreatedModal from "@/components/dashboard/InvitationCreatedModal";
import MobileBottomNav from "@/components/dashboard/MobileBottomNav";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";

export default function InvitationDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreatedModal, setShowCreatedModal] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("created") === "true"
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);

  const handleShare = async () => {
    const inviteUrl = `${window.location.origin}/invite/${inv?.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Convite de Casamento — ${inv?.brideName} & ${inv?.groomName}`,
          text: `Estão convidados para o nosso casamento! Confirme a presença aqui:`,
          url: inviteUrl,
        });
        return;
      } catch {
        // User dismissed share sheet — fall through to clipboard
      }
    }
    // Clipboard fallback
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
      } catch (err) {
        console.error("Error polling payment status in dashboard:", err);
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
  const declined = guests.filter(g => g.status === "DECLINED").reduce((a, g) => a + g.count, 0);

  const togglePublish = async () => {
    if (!inv) return;
    const isPublished = inv.status === "PUBLISHED";
    if (!isPublished && !inv.isPaid) {
      setConfirmModal({
        show: true,
        title: "Ativação Necessária 💳",
        description: "Para publicar o seu convite de casamento e torná-lo acessível a todos os seus convidados, é necessário efetuar a ativação (pagamento) do convite.",
        confirmText: "Ativar Convite",
        icon: AlertTriangle,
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
      icon: AlertTriangle,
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

      <DashboardHeader inv={inv} onTogglePublish={togglePublish} />

      <main className="dash-main">
        <PaymentStatusBanner inv={inv} id={id as string} />

        <GuestStatsRow
          invitationId={id as string}
          totalGuests={totalGuests}
          confirmed={confirmed}
          pending={pending}
          declined={declined}
        />

        <InvitationHeroBanner
          inv={inv}
          invitationId={id as string}
          template={tmpl}
          copiedLink={copiedLink}
          onShare={handleShare}
        />

        <CoupleCards inv={inv} />

        <PlanningProgressSection
          inv={inv}
          invitationId={id as string}
          guests={guests}
          totalGuests={totalGuests}
          confirmed={confirmed}
        />

        <GuestManagementPromoCard
          invitationId={id as string}
          totalGuests={totalGuests}
          confirmed={confirmed}
          pending={pending}
        />

        {inv.showGuestbook && (
          <GuestbookWidget inv={inv} invitationId={id as string} messages={messages} />
        )}

        <InvitationCreatedModal
          show={showCreatedModal}
          invitationId={id as string}
          onClose={() => setShowCreatedModal(false)}
        />

        <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />
      </main>

      <MobileBottomNav invitationId={id as string} inviteId={inv.id} />
    </>
  );
}
