"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Loader2, User, Send, EyeOff } from "lucide-react";
import {
  getInvitation, saveInvitationResult, getGuests, getMessages,
  type Invitation, type Guest, type Message
} from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getCurrentUser } from "@/lib/users";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationHeader from "@/components/dashboard/InvitationNav";
import PublishToggleButton from "@/components/dashboard/PublishToggleButton";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";
import DashboardHero from "@/components/dashboard/overview/DashboardHero";
import CountdownCard from "@/components/dashboard/overview/CountdownCard";
import PlanningProgress from "@/components/dashboard/overview/PlanningProgress";
import RecentActivity from "@/components/dashboard/overview/RecentActivity";
import InvitationCreatedModal from "@/components/dashboard/overview/InvitationCreatedModal";
import NextStepCard from "@/components/dashboard/overview/NextStepCard";
import RetentionNotice from "@/components/dashboard/overview/RetentionNotice";
import PlanNotice from "@/components/dashboard/overview/PlanNotice";
import { eventName, invitationNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import { countPeople, headcountStats } from "@/lib/guests/headcount";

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
  const { success, error } = useToast();

  const handleShare = async () => {
    const inviteUrl = `${window.location.origin}${invitePreviewPath(inv ?? {})}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: isBirthday(inv) ? `Convite — ${eventName(inv ?? {})}` : `Convite de Casamento — ${invitationNames(inv ?? {}, "bride-first")}`,
          text: isBirthday(inv) ? "Vejam o convite:" : "Vejam o nosso convite de casamento:",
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
      if (!id) return;
      // All at once rather than one after another: each is a round trip, and
      // the page shows a spinner until the last one lands.
      const [user, data, guestsData, messagesData] = await Promise.all([
        getCurrentUser(), getInvitation(id as string), getGuests(id as string), getMessages(id as string),
      ]);
      if (!user) {
        router.push("/login");
        return;
      }
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }
      setInv(data);
      setGuests(guestsData);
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
  const heroStats = headcountStats(countPeople(guests));

  const togglePublish = async () => {
    if (!inv) return;
    const isPublished = inv.status === "PUBLISHED";
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: isPublished ? EyeOff : Send,
      title: isPublished ? "Voltar a rascunho?" : "Publicar o convite?",
      description: isPublished
        ? "Os convidados deixam de conseguir abrir o convite até o voltar a publicar. Os links que já enviou continuam iguais."
        : "Os convidados passam a conseguir abrir o convite pelo link de cada um. Pode voltar a rascunho a qualquer momento.",
      confirmText: isPublished ? "Voltar a rascunho" : "Publicar",
      onConfirm: async () => {
        const updated: Invitation = { ...inv, status: isPublished ? "DRAFT" : "PUBLISHED" };
        const saved = await saveInvitationResult(updated);
        if ("error" in saved) {
          // The server's reason when publishing is refused (no plan yet, src/lib/plan-limits.ts).
          error(isPublished ? "Não foi possível passar o convite a rascunho. Tente novamente." : saved.error);
          return;
        }
        setInv(updated);
        success(isPublished ? "O convite voltou a rascunho." : "Convite publicado! Já pode enviar os links aos convidados.");
      }
    });
  };

  return (
    <>
      <div className="mesh-bg" />

      <InvitationHeader
        id={id as string}
        inv={inv}
        active="home"
        actions={<>
          <ThemeToggle />
          <Link href="/dashboard/profile" className="btn btn-ghost btn-sm btn-icon" title="Conta e terminar sessão" aria-label="Conta e terminar sessão">
            <User size={15} />
          </Link>
          <PublishToggleButton published={inv.status === "PUBLISHED"} onToggle={togglePublish} />
        </>}
      />

      <main className="dash-main">
        <RetentionNotice invitationId={id as string} />
        <PlanNotice hasPlan={!!inv.planId} eventTitle={inv.title} />
        <NextStepCard inv={inv} guests={guests} id={id as string} onPublish={togglePublish} />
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
          </aside>
        </div>

        {showCreatedModal && (
          <InvitationCreatedModal id={id as string} onClose={() => setShowCreatedModal(false)} />
        )}

        <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />
      </main>

    </>
  );
}
