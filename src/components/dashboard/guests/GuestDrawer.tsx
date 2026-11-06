"use client";
import React, { useRef, useState } from "react";
import { X, User, Phone, Users, UserPlus, ChevronDown, Check, Loader2, Trash2, MessageSquare, Eye, Link as LinkIcon, Tag, Image as ImageIcon, FileText, Send } from "lucide-react";
import Portal from "@/components/ui/Portal";
import RsvpCardPreview from "./RsvpCardPreview";
import { type Table, type GuestGroup, type SentMessage } from "@/lib/invitations";
import { UNGROUPED_LABEL } from "@/lib/guests/groups";
import { getInitials, getNameHue } from "@/lib/guestAvatar";
import { renderFormattedText } from "@/lib/richText";
import { slugifyName } from "@/lib/slug";
import { formatRelativeTime } from "@/lib/date-utils";
import { COMPANION_NAME_MAX_LENGTH } from "@/lib/companion-names";
import NameChipsInput from "@/components/ui/NameChipsInput";
import type { GuestFormValues } from "@/hooks/guests/useGuestCrud";
import { peopleComing } from "@/lib/guests/attending";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface GuestDrawerGuest {
  id: string;
  name: string;
  slug?: string | null;
  openedCount?: number;
  /** When they last opened their link (ISO). */
  lastOpenedAt?: string | null;
  /** RSVP status; the card can be printed whatever it is, with a note
   * when the guest hasn't confirmed. */
  status?: string;
  phone?: string | null;
}

interface GuestDrawerProps {
  show: boolean;
  /** null/undefined = create mode. A guest object = edit mode. */
  guest?: GuestDrawerGuest | null;
  guestForm: GuestFormValues;
  setGuestForm: React.Dispatch<React.SetStateAction<GuestFormValues>>;
  /** Invitation's own slug, used to preview the guest's full invite URL. */
  eventSlug?: string;
  tables: Table[];
  /** The invitation's guest groups, for the "Grupo" picker. */
  groups?: GuestGroup[];
  /** Opens the group manager, from the hint shown when there are no groups yet. */
  onManageGroups?: () => void;
  saving?: boolean;
  /** `addAnother`: the owner chose "Guardar e adicionar outro" (create mode). */
  onSubmit: (e: React.FormEvent, addAnother?: boolean) => void;
  /** Another guest this one looks like a duplicate of (same name), to warn about. */
  duplicateWarning?: string | null;
  onClose: () => void;
  onDelete?: () => void;
  onSendMessage?: () => void;
  /** WhatsApps the guest the reply to their answer again (confirmed or declined). */
  onResendRsvpReply?: () => Promise<void>;
  /** WhatsApps a guest who hasn't answered the invitation again (not the reminder). */
  onResendInvite?: () => Promise<void>;
  sentMessages?: SentMessage[];
  loadingHistory?: boolean;
}

export default function GuestDrawer({
  show,
  guest,
  guestForm,
  setGuestForm,
  eventSlug,
  tables,
  groups = [],
  onManageGroups,
  saving = false,
  onSubmit,
  duplicateWarning,
  onClose,
  onDelete,
  onSendMessage,
  onResendRsvpReply,
  onResendInvite,
  sentMessages = [],
  loadingHistory = false,
}: GuestDrawerProps) {
  const isEdit = !!guest;
  const [activeTab, setActiveTab] = useState<"details" | "history">("details");
  // Which submit button was used: plain save, or save and start the next guest.
  const addAnother = useRef(false);
  // Only name, phone and party size show at first; the rest waits behind
  // "Mais opções", whose label lists whatever is already set there.
  const [showMore, setShowMore] = useState(false);
  const [resending, setResending] = useState(false);
  const answered = guest?.status === "CONFIRMED" || guest?.status === "DECLINED";
  const handleResend = async () => {
    if (!onResendRsvpReply) return;
    setResending(true);
    try {
      await onResendRsvpReply();
    } finally {
      setResending(false);
    }
  };
  const [resendingInvite, setResendingInvite] = useState(false);
  // Before anything reached them, the ordinary send already goes as the invitation.
  const reached = sentMessages.some((m) => m.status === "SENT");
  const handleResendInvite = async () => {
    if (!onResendInvite) return;
    setResendingInvite(true);
    try {
      await onResendInvite();
    } finally {
      setResendingInvite(false);
    }
  };
  const tableName = tables.find((t) => t.id === guestForm.tableId)?.name;
  const groupName = groups.find((g) => g.id === guestForm.groupId)?.name;
  // Room for one name per other person coming (fewer when "Quantos vêm" is
  // below the invite). If that drops, the names past it are only hidden (and
  // left out when saving).
  const companionSlots = Math.max(peopleComing(guestForm) - 1, 0);
  const companions = (guestForm.companionNames ?? []).filter((n) => n.trim()).slice(0, companionSlots);
  const namedCompanions = companions.length;
  // "Quantos vêm": blank means everyone invited.
  const fewerComing = guestForm.attendingCount != null && guestForm.attendingCount < guestForm.count ? guestForm.attendingCount : null;
  const moreSummary = [
    fewerComing != null && `vêm ${fewerComing} de ${guestForm.count}`,
    namedCompanions > 0 && `${namedCompanions} ${namedCompanions === 1 ? "acompanhante" : "acompanhantes"}`,
    groupName,
    tableName,
    guestForm.message.trim() && "mensagem própria",
  ].filter(Boolean).join(" · ");

  const panelRef = useRef<HTMLDivElement>(null);
  useDialogA11y(panelRef, show, onClose);

  if (!show) return null;

  const guestLogs = guest ? sentMessages.filter((m) => m.guestId === guest.id) : [];

  return (
    <Portal>
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes drawerSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes drawerFadeIn { from { opacity: 0; } to { opacity: 1; } }
        .guest-drawer-panel { animation: drawerSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .guest-drawer-backdrop { animation: drawerFadeIn 0.2s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .guest-drawer-panel { animation-name: drawerFadeIn; }
        }
        @media (max-width: 560px) {
          .guest-drawer-panel { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
        }
      `}} />
      <div
        className="guest-drawer-backdrop"
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          backdropFilter: "blur(4px)",
          zIndex: 300,
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-drawer-title"
          tabIndex={-1}
          className="guest-drawer-panel"
          style={{
            outline: "none",
            position: "fixed",
            top: 0,
            right: 0,
            height: "100dvh",
            width: "min(460px, 100vw)",
            maxWidth: "100vw",
            background: "hsl(var(--card))",
            borderLeft: "1px solid hsl(var(--border))",
            boxShadow: "-20px 0 60px rgba(0,0,0,0.25)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Header */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            padding: "1.5rem",
            borderBottom: "1px solid hsl(var(--border))",
            flexShrink: 0,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", minWidth: 0 }}>
              {isEdit ? (
                <div style={{
                  width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "0.85rem", fontWeight: 700, color: "white",
                  background: `linear-gradient(135deg, hsl(${getNameHue(guest!.name)} 65% 55%), hsl(${(getNameHue(guest!.name) + 40) % 360} 70% 60%))`,
                }}>
                  {getInitials(guest!.name)}
                </div>
              ) : (
                <div style={{
                  width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: "hsl(var(--p)/0.12)", color: "hsl(var(--p))",
                }}>
                  <UserPlus size={18} />
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <h2 id="guest-drawer-title" style={{ fontSize: "1.15rem", fontWeight: 700, fontFamily: "var(--serif)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {isEdit ? guest!.name : "Novo Convidado"}
                </h2>
                {isEdit && (
                  <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    <Eye size={11} /> {guest!.openedCount ?? 0} visualizações
                    {guest!.lastOpenedAt && <span data-testid="guest-last-opened">· aberto {formatRelativeTime(guest!.lastOpenedAt)}</span>}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="btn btn-ghost"
              style={{ padding: "0.5rem", borderRadius: "50%", width: "2.25rem", height: "2.25rem", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Tabs (edit mode only) */}
          {isEdit && (
            <div style={{ display: "flex", gap: "0.25rem", padding: "0.75rem 1.5rem 0", flexShrink: 0 }}>
              {(["details", "history"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: "0.6rem 1rem",
                    background: "none",
                    border: "none",
                    borderBottom: activeTab === tab ? "2px solid hsl(var(--p))" : "2px solid transparent",
                    color: activeTab === tab ? "hsl(var(--p))" : "hsl(var(--fg2))",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    cursor: "pointer",
                  }}
                >
                  {tab === "details" ? "Detalhes" : "Histórico"}
                </button>
              ))}
            </div>
          )}

          {/* Body */}
          <div style={{ flex: 1, overflowY: "auto", padding: "1.5rem" }}>
            {activeTab === "details" ? (
              <form id="guest-drawer-form" onSubmit={(e) => { onSubmit(e, addAnother.current); addAnother.current = false; }} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div className="field">
                  <label htmlFor="guest-drawer-name" className="label">Nome do Convidado / Família</label>
                  <div className="input-wrap">
                    <User className="input-icon" size={17} />
                    <input
                      id="guest-drawer-name"
                      type="text" required className="input" placeholder="Ex: Família Silva"
                      autoFocus={!isEdit}
                      value={guestForm.name}
                      onChange={(e) => setGuestForm((p) => ({ ...p, name: e.target.value }))}
                    />
                  </div>
                  {duplicateWarning && (
                    <p role="status" style={{ fontSize: "0.78rem", color: "hsl(38 92% 40%)", fontWeight: 600, margin: "0.4rem 0 0" }}>
                      ⚠️ {duplicateWarning}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="guest-drawer-telemovel-opcional" className="label">Telemóvel (Opcional)</label>
                  <div className="input-wrap">
                    <Phone className="input-icon" size={17} />
                    <input id="guest-drawer-telemovel-opcional"
                      type="tel" className="input" placeholder="84 000 0000 ou +351 …"
                      value={guestForm.phone}
                      onChange={(e) => setGuestForm((p) => ({ ...p, phone: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="guest-drawer-count">Quantas pessoas</label>
                  <div className="input-wrap">
                    <Users className="input-icon" size={17} />
                    <input
                      id="guest-drawer-count" type="number" min="1" className="input"
                      value={guestForm.count}
                      onChange={(e) => {
                        const count = parseInt(e.target.value) || 1;
                        setGuestForm((p) => ({ ...p, count }));
                      }}
                    />
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0.4rem 0 0" }}>Incluindo o convidado (ex.: 2 para um casal).</p>
                </div>
                <button
                  type="button"
                  className="guest-drawer-more"
                  aria-expanded={showMore}
                  onClick={() => setShowMore((v) => !v)}
                >
                  <span style={{ fontWeight: 700 }}>Mais opções</span>
                  <span className="guest-drawer-more-summary">{moreSummary || "grupo, mesa, link, mensagem"}</span>
                  <ChevronDown size={16} style={{ flexShrink: 0, transform: showMore ? "rotate(180deg)" : undefined, transition: "transform 0.15s ease" }} />
                </button>
                {showMore && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {companionSlots > 0 && (
                    <div className="field" data-testid="guest-drawer-companions">
                      <span className="label">Nomes dos acompanhantes (Opcional)</span>
                      <NameChipsInput
                        names={companions}
                        max={companionSlots}
                        onChange={(names) => setGuestForm((p) => ({ ...p, companionNames: names }))}
                        label="Nome do acompanhante"
                        placeholder="Escreva um nome e carregue Enter"
                        maxLength={COMPANION_NAME_MAX_LENGTH}
                        inputClassName="input"
                        colors={{ accent: "hsl(var(--p))", text: "hsl(var(--fg))", muted: "hsl(var(--fg2))" }}
                      />
                      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0.4rem 0 0" }}>Com «Pedir os nomes dos acompanhantes» ligado nas definições, o convidado vê estes nomes ao confirmar e pode deixá-los, corrigi-los ou retirá-los.</p>
                    </div>
                  )}
                  {guestForm.count > 1 && (
                    <div className="field">
                      <label className="label" htmlFor="guest-drawer-attending">Quantos vêm</label>
                      <div className="input-wrap">
                        <Users className="input-icon" size={17} />
                        <input
                          id="guest-drawer-attending" type="number" min="1" max={guestForm.count} className="input"
                          placeholder={`Todos (${guestForm.count})`}
                          value={fewerComing ?? ""}
                          onChange={(e) => {
                            const n = parseInt(e.target.value);
                            setGuestForm((p) => ({ ...p, attendingCount: Number.isNaN(n) ? null : Math.min(Math.max(n, 1), p.count) }));
                          }}
                        />
                      </div>
                      <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0.4rem 0 0" }}>Se confirmaram para menos pessoas do que o convite. Vazio: vêm todos.</p>
                    </div>
                  )}
                <div className="field">
                  <label className="label" htmlFor="guest-drawer-group">Grupo (Opcional)</label>
                  <div className="input-wrap">
                    <Tag className="input-icon" size={17} />
                    <select
                      id="guest-drawer-group"
                      className="input"
                      value={guestForm.groupId}
                      onChange={(e) => setGuestForm((p) => ({ ...p, groupId: e.target.value }))}
                    >
                      <option value="">{UNGROUPED_LABEL}</option>
                      {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </div>
                  {groups.length === 0 && (
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0.4rem 0 0" }}>
                      Ainda não há grupos (ex.: Família da Noiva, Amigos).{" "}
                      {onManageGroups && (
                        <button
                          type="button"
                          onClick={onManageGroups}
                          style={{ background: "none", border: "none", padding: 0, color: "hsl(var(--p))", fontWeight: 700, cursor: "pointer", fontSize: "inherit" }}
                        >
                          Criar grupos
                        </button>
                      )}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="guest-drawer-mesa-opcional" className="label">Mesa (Opcional)</label>
                  <div className="input-wrap">
                    <svg className="input-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12h16" /><path d="M4 18h16" /><path d="M4 6h16" /><path d="M12 6v12" />
                    </svg>
                    <select id="guest-drawer-mesa-opcional"
                      className="input"
                      value={guestForm.tableId}
                      onChange={(e) => setGuestForm((p) => ({ ...p, tableId: e.target.value }))}
                    >
                      <option value="">Sem Mesa</option>
                      {tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0.4rem 0 0" }}>
                    Para uma visão geral com arrastar-e-largar, use o separador &quot;Mesas&quot;.
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="guest-drawer-mensagem-personalizada-do-convite" className="label">Mensagem Personalizada do Convite (Opcional)</label>
                  <textarea id="guest-drawer-mensagem-personalizada-do-convite"
                    className="input"
                    rows={3}
                    style={{ borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", color: "hsl(var(--fg))", padding: "1rem 1.25rem", fontSize: "0.95rem", lineHeight: 1.45, resize: "vertical" }}
                    placeholder="Mensagem específica para este convidado. Deixe em branco para usar a mensagem padrão do convite."
                    value={guestForm.message}
                    onChange={(e) => setGuestForm((p) => ({ ...p, message: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label htmlFor="guest-drawer-link-personalizado-opcional" className="label">Link Personalizado (Opcional)</label>
                  <div className="input-wrap">
                    <LinkIcon className="input-icon" size={17} />
                    <input id="guest-drawer-link-personalizado-opcional"
                      type="text" className="input" placeholder="Ex: mauro-cumbe"
                      value={guestForm.slug}
                      onChange={(e) => setGuestForm((p) => ({ ...p, slug: e.target.value }))}
                    />
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0.4rem 0 0", wordBreak: "break-all" }}>
                    {eventSlug ? `${typeof window !== "undefined" ? window.location.host : ""}/${eventSlug}/` : "/"}
                    <strong>{slugifyName(guestForm.slug.trim() || guestForm.name, "...")}</strong>
                    {/* Every new or changed link gets a random code on the end
                        (generateUniqueGuestSlug()), so it can't be guessed. */}
                    {(!isEdit || slugifyName(guestForm.slug.trim()) !== guest?.slug) && <strong>-xxxxxxxx</strong>}
                    {" — deixe em branco para gerar a partir do nome. Um código aleatório é adicionado no fim, para que ninguém adivinhe o link."}
                  </p>
                </div>

                  </div>
                )}
                {isEdit && (
                  <div className="field" data-testid="guest-drawer-invite-image">
                    <label className="label">Convite em Imagem</label>
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0 0 0.6rem", lineHeight: 1.4 }}>
                      O convite deste convidado numa só imagem, com o seu nome e o seu link. Pode ir com as mensagens de WhatsApp, ou guarde-a para enviar ou imprimir.
                    </p>
                    <RsvpCardPreview
                      src={`/api/guests/${encodeURIComponent(guest!.id)}/invite-image`}
                      colors={{ primary: "hsl(var(--p))", muted: "hsl(var(--fg2))", border: "hsl(var(--border))" }}
                      alt={`Convite em imagem para ${guest!.name}`}
                      linkLabel="Ver o convite em imagem em tamanho real"
                      testId="invite-image-preview"
                    />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      {([["png", "Foto", ImageIcon], ["pdf", "PDF", FileText]] as const).map(([format, label, Icon]) => (
                        <a
                          key={format}
                          href={`/api/guests/${encodeURIComponent(guest!.id)}/invite-image?format=${format}`}
                          download
                          className="btn btn-ghost"
                          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.85rem", padding: "0.7rem", textDecoration: "none" }}
                        >
                          <Icon size={15} /> {label}
                        </a>
                      ))}
                    </div>
                    {onResendInvite && guest!.status === "PENDING" && guest!.phone && (
                      <button
                        type="button"
                        onClick={handleResendInvite}
                        disabled={resendingInvite}
                        className="btn btn-ghost"
                        data-testid="guest-drawer-resend-invite"
                        style={{ width: "100%", marginTop: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.85rem", padding: "0.7rem" }}
                        title="Envia outra vez o convite, com a imagem e os botões para responder, em vez do lembrete"
                      >
                        {resendingInvite ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                        {reached ? "Reenviar convite por WhatsApp" : "Enviar convite por WhatsApp"}
                      </button>
                    )}
                  </div>
                )}
                {isEdit && (
                  <div className="field" data-testid="guest-drawer-card">
                    <label className="label">Cartão de Confirmação</label>
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.75)", margin: "0 0 0.6rem", lineHeight: 1.4 }}>
                      O convite personalizado deste convidado, para guardar ou imprimir.
                    </p>
                    {guest!.status !== "CONFIRMED" && (
                      <p data-testid="guest-drawer-card-unconfirmed" style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", fontStyle: "italic", margin: "0 0 0.6rem", lineHeight: 1.4 }}>
                        Este convidado ainda não confirmou no convite, mas o cartão diz &quot;Presença confirmada&quot;. Imprima-o se ele confirmou de outra forma.
                      </p>
                    )}
                    <RsvpCardPreview
                      src={`/api/guests/${encodeURIComponent(guest!.id)}/rsvp-card`}
                      colors={{ primary: "hsl(var(--p))", muted: "hsl(var(--fg2))", border: "hsl(var(--border))" }}
                    />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      {([["png", "Foto", ImageIcon], ["pdf", "PDF", FileText]] as const).map(([format, label, Icon]) => (
                        <a
                          key={format}
                          href={`/api/guests/${encodeURIComponent(guest!.id)}/rsvp-card?format=${format}`}
                          download
                          className="btn btn-ghost"
                          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.85rem", padding: "0.7rem", textDecoration: "none" }}
                        >
                          <Icon size={15} /> {label}
                        </a>
                      ))}
                    </div>
                    {onResendRsvpReply && answered && guest!.phone && (
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={resending}
                        className="btn btn-ghost"
                        data-testid="guest-drawer-resend-rsvp"
                        style={{ width: "100%", marginTop: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.85rem", padding: "0.7rem" }}
                        title="Envia outra vez a mensagem que o convidado recebeu quando respondeu ao convite"
                      >
                        {resending ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                        {guest!.status === "CONFIRMED" ? "Reenviar confirmação por WhatsApp" : "Reenviar resposta por WhatsApp"}
                      </button>
                    )}
                  </div>
                )}

                {isEdit && (
                  <div style={{
                    marginTop: "0.5rem",
                    padding: "1.1rem",
                    borderRadius: "1.1rem",
                    border: "1px dashed hsl(var(--error) / 0.4)",
                    background: "hsl(var(--error) / 0.03)",
                  }}>
                    <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "hsl(var(--error))", margin: "0 0 0.4rem" }}>
                      Zona de Perigo
                    </h3>
                    <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2) / 0.8)", margin: "0 0 0.85rem", lineHeight: 1.4 }}>
                      Remove este convidado e todo o histórico associado permanentemente.
                    </p>
                    <button
                      type="button"
                      onClick={onDelete}
                      className="btn"
                      style={{
                        background: "hsl(var(--error)/0.1)", border: "1px solid hsl(var(--error)/0.3)", color: "hsl(var(--error))",
                        width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                        fontSize: "0.85rem", padding: "0.7rem", borderRadius: "999px", fontWeight: 600,
                      }}
                    >
                      <Trash2 size={14} /> Excluir Convidado
                    </button>
                  </div>
                )}
              </form>
            ) : (
              <div>
                {loadingHistory ? (
                  <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
                    <Loader2 size={24} className="spin" style={{ color: "hsl(var(--p))" }} />
                  </div>
                ) : guestLogs.length === 0 ? (
                  <div style={{
                    padding: "2.5rem 1rem", textAlign: "center", borderRadius: "1rem",
                    background: "hsl(var(--fg)/0.01)", border: "1px dashed hsl(var(--border))",
                    color: "hsl(var(--fg2)/0.6)", fontSize: "0.85rem",
                  }}>
                    Nenhuma mensagem enviada para este convidado.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {guestLogs.map((log) => {
                      const date = new Date(log.createdAt);
                      const isWA = log.channel === "WHATSAPP";
                      return (
                        <div key={log.id} style={{ display: "flex", flexDirection: "column", alignItems: isWA ? "flex-end" : "flex-start", width: "100%" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.72rem", color: "hsl(var(--fg2)/0.65)", marginBottom: "0.25rem", padding: "0 0.25rem" }}>
                            <span>{isWA ? "🟢 WhatsApp" : "📝 Manual"}</span>
                            <span>•</span>
                            <span>{date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                            {log.status === "SENT" ? (
                              <span style={{ color: "hsl(var(--ok))", fontWeight: 700 }}>✓ Enviada</span>
                            ) : (
                              <span style={{ color: "hsl(0 80% 60%)", fontWeight: 700 }}>❌ Falhou</span>
                            )}
                          </div>
                          <div style={{
                            background: isWA ? "hsl(var(--ok) / 0.07)" : "hsl(var(--p)/0.06)",
                            border: isWA ? "1px solid hsl(var(--ok) / 0.15)" : "1px solid hsl(var(--p)/0.15)",
                            borderRadius: isWA ? "12px 12px 0 12px" : "12px 12px 12px 0",
                            padding: "0.85rem 1rem", fontSize: "0.84rem", color: "hsl(var(--fg))",
                            maxWidth: "85%", lineHeight: 1.45, whiteSpace: "pre-wrap", wordBreak: "break-word",
                          }}>
                            {renderFormattedText(log.message, "whatsapp")}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{
            display: "flex", flexWrap: "wrap-reverse", gap: "0.6rem", padding: "1rem 1.5rem",
            borderTop: "1px solid hsl(var(--border))", flexShrink: 0,
          }}>
            {isEdit && onSendMessage && (
              <button
                type="button"
                onClick={onSendMessage}
                className="btn btn-ghost"
                style={{ padding: "0.85rem 1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                title="Enviar Mensagem"
              >
                <MessageSquare size={16} />
              </button>
            )}
            {!isEdit && (
              <button
                type="submit"
                form="guest-drawer-form"
                disabled={saving}
                onClick={() => { addAnother.current = true; }}
                className="btn btn-ghost"
                style={{ flex: "1 1 11rem", fontSize: "0.88rem", padding: "0.8rem 0.75rem" }}
                title="Guarda este convidado e deixa o formulário pronto para o próximo"
              >
                Guardar e adicionar outro
              </button>
            )}
            <button
              type="submit"
              form="guest-drawer-form"
              disabled={saving || activeTab === "history"}
              className="btn btn-primary"
              style={{ color: "white", flex: "1 1 11rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
            >
              {saving ? <Loader2 size={16} className="spin" /> : isEdit ? <Check size={16} /> : <UserPlus size={16} />}
              <span>{isEdit ? "Salvar Alterações" : "Adicionar Convidado"}</span>
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
