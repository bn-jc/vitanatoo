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
import { useEssentials } from "@/hooks/useEssentials";
import { useInstance } from "@/lib/InstanceContext";
import { publishDescription } from "@/lib/publish-confirm";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationHeader from "@/components/dashboard/InvitationNav";
import PublishToggleButton from "@/components/dashboard/PublishToggleButton";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";
import DashboardHero from "@/components/dashboard/overview/DashboardHero";
import CountdownCard from "@/components/dashboard/overview/CountdownCard";
import PlanningProgress from "@/components/dashboard/overview/PlanningProgress";
import RecentActivity from "@/components/dashboard/overview/RecentActivity";
import InvitationReady from "@/components/dashboard/overview/InvitationReady";
import EssentialsCard from "@/components/dashboard/overview/EssentialsCard";
import IdeasCard from "@/components/dashboard/overview/IdeasCard";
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
  const [justCreated, setJustCreated] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("created") === "true"
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const { success, error } = useToast();
  const { mode } = useInstance();
  const { essentials, dismiss: dismissEssentials } = useEssentials(inv, guests.length > 0, mode);

  const handleShare = async () => {
    const inviteUrl = `${window.location.origin}${invitePreviewPath(inv ?? {})}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: isBirthday(inv) ? `Convite — ${eventName(inv ?? {})}` : `Convite de Casamento — ${invitationNames(inv ?? {})}`,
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
  const heroStats = guests.length > 0 ? headcountStats(countPeople(guests)) : [];

  const leaveJustCreated = () => {
    setJustCreated(false);
    // So a reload, or coming back, doesn't start it over.
    window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const togglePublish = async () => {
    if (!inv) return;
    const isPublished = inv.status === "PUBLISHED";
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: isPublished ? EyeOff : Send,
      title: isPublished ? "Voltar a rascunho?" : "Publicar o convite?",
      ...(isPublished
        ? { description: "Os convidados deixam de conseguir abrir o convite até o voltar a publicar. Os links que já enviou continuam iguais." }
        : publishDescription(inv, mode)),
      confirmText: isPublished ? "Voltar a rascunho" : "Publicar",
      onConfirm: async () => {
        const saved = await saveInvitationResult({ ...inv, status: isPublished ? "DRAFT" : "PUBLISHED" });
        if ("error" in saved) {
          // The server's reason when publishing is refused (the plan's limits, src/lib/plan-limits.ts).
          error(isPublished ? "Não foi possível passar o convite a rascunho. Tente novamente." : saved.error);
          return;
        }
        setInv(saved.invitation);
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
        heading={!justCreated}
        actions={<>
          <ThemeToggle />
          <Link href="/dashboard/profile" className="btn btn-ghost btn-sm btn-icon" title="Conta e terminar sessão" aria-label="Conta e terminar sessão">
            <User size={15} />
          </Link>
          {/* Quiet here: once it's ready, "Publicar convite" is the next step below. */}
          <PublishToggleButton published={inv.status === "PUBLISHED"} ready={false} onToggle={togglePublish} />
        </>}
      />

      {/* Takes the focus when a card on it is closed. */}
      <main className="dash-main" tabIndex={-1} style={{ outline: "none" }}>
        {justCreated && <InvitationReady inv={inv} onSaved={setInv} onDone={leaveJustCreated} />}
        <RetentionNotice inv={inv} />
        {!justCreated && <NextStepCard inv={inv} guests={guests} id={id as string} onPublish={togglePublish} onSaved={setInv} />}
        {!justCreated && <EssentialsCard inv={inv} essentials={essentials} onSaved={setInv} onDismiss={dismissEssentials} />}
        {/* What the plan has comes after what to do, and not over the new invitation. */}
        {!justCreated && <PlanNotice inv={inv} />}
        {/* Its picture and "add a cover" would repeat what InvitationReady shows. */}
        {!justCreated && <DashboardHero inv={inv} tmpl={tmpl} id={id as string} stats={heroStats} onShare={handleShare} copiedLink={copiedLink} askCover={essentials.length === 0} onSaved={setInv} />}

        <div className="dash-overview-grid">
          <div className="dash-overview-main">
            {!justCreated && <IdeasCard inv={inv} guests={guests} waiting={essentials.length > 0} onSaved={setInv} />}
            {/* Only once there's something to count: a new customer isn't met by zeros. */}
            {guests.length > 0 && <PlanningProgress inv={inv} guests={guests} id={id as string} />}
            {(guests.length > 0 || messages.length > 0) && (
              <RecentActivity
                guests={guests}
                messages={messages}
                requireMessageModeration={inv.requireMessageModeration}
                muralHref={inv.showGuestbook ? `/dashboard/${id}/messages` : undefined}
              />
            )}
          </div>

          <aside className="dash-overview-aside">
            {!justCreated && inv.showCountdown && inv.eventDate && <CountdownCard eventDate={inv.eventDate} />}
          </aside>
        </div>

        <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />
      </main>

    </>
  );
}
