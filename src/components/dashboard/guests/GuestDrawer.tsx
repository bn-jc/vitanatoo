"use client";
import React, { useRef, useState } from "react";
import { User, Phone, Users, UserPlus, Plus, ChevronDown, Check, Copy, ExternalLink, Loader2, Trash2 } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { type Table, type GuestGroup, type SentMessage, type InviteColors } from "@/lib/invitations";
import CountInput from "@/components/ui/CountInput";
import type { GuestFormValues } from "@/hooks/guests/useGuestCrud";
import { peopleComing } from "@/lib/guests/attending";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import GuestDrawerHeader from "./drawer/GuestDrawerHeader";
import GuestMoreOptions from "./drawer/GuestMoreOptions";
import { getStatusConfig, GUEST_STATUSES } from "./GuestStatusBadge";
import { WhatsAppIcon } from "./GuestTableRow";
import { radioKeys } from "@/lib/radio-keys";
import GuestImageField from "./drawer/GuestImageField";
import GuestMessageHistory from "./drawer/GuestMessageHistory";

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
  /** The invitation's colours, for the personal message's "Cor" swatches. */
  textColours?: InviteColors;
  tables: Table[];
  /** The invitation's guest groups, for the "Grupo" picker. */
  groups?: GuestGroup[];
  /** Group names to suggest for this type of event (suggestedGroupNames). */
  suggestedNames?: readonly string[];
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
  onCopyLink?: () => void;
  /** Their link was just copied. */
  linkCopied?: boolean;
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
  textColours,
  tables,
  groups = [],
  suggestedNames,
  onManageGroups,
  saving = false,
  onSubmit,
  duplicateWarning,
  onClose,
  onDelete,
  onSendMessage,
  onCopyLink,
  linkCopied = false,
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
  // The second number's field, opened by its link (always there once there's one).
  const [showSecondPhone, setShowSecondPhone] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const answered = guest?.status === "CONFIRMED" || guest?.status === "DECLINED";
  // Before anything reached them, the ordinary send already goes as the invitation.
  const reached = sentMessages.some((m) => m.status === "SENT");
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
  const guestImageSrc = (route: "invite-image" | "rsvp-card") => `/api/guests/${encodeURIComponent(guest!.id)}/${route}`;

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
          <GuestDrawerHeader guest={guest} onClose={onClose} />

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
                {isEdit && (
                  <div className="guest-drawer-links">
                    {onCopyLink && (
                      <button type="button" className="btn btn-ghost" onClick={onCopyLink}>
                        {linkCopied ? <Check size={16} /> : <Copy size={16} />} {linkCopied ? "Link copiado" : "Copiar link"}
                      </button>
                    )}
                    <a className="btn btn-ghost" href={`/${eventSlug}/${guest!.slug}`} target="_blank" rel="noreferrer">
                      <ExternalLink size={16} /> Ver convite
                    </a>
                  </div>
                )}
                {isEdit && (
                  <div className="field">
                    <span id="guest-drawer-answer" className="label">Resposta</span>
                    <div role="radiogroup" aria-labelledby="guest-drawer-answer" className="guest-drawer-answers" onKeyDown={radioKeys}>
                      {GUEST_STATUSES.map((value) => {
                        const { label, icon: Icon, color, bg } = getStatusConfig(value);
                        const on = (guestForm.status ?? guest!.status ?? "PENDING") === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            tabIndex={on ? 0 : -1}
                            style={on ? { color, background: bg, borderColor: color } : undefined}
                            onClick={() => setGuestForm((p) => ({ ...p, status: value }))}
                          >
                            <Icon size={14} strokeWidth={2.5} aria-hidden="true" /> {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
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
                    <p role="status" style={{ fontSize: "0.78rem", color: "hsl(var(--warn))", fontWeight: 600, margin: "0.4rem 0 0" }}>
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
                  {!showSecondPhone && !guestForm.secondPhone && (
                    <button
                      type="button"
                      onClick={() => setShowSecondPhone(true)}
                      style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: "0.35rem", minHeight: 44, background: "none", border: "none", padding: 0, color: "hsl(var(--p))", fontWeight: 700, fontSize: "0.82rem", cursor: "pointer" }}
                    >
                      <Plus size={14} /> Adicionar outro número
                    </button>
                  )}
                </div>

                {(showSecondPhone || !!guestForm.secondPhone) && (
                  <div className="field">
                    <label htmlFor="guest-drawer-second-phone" className="label">Outro telemóvel (Opcional)</label>
                    <div className="input-wrap">
                      <Phone className="input-icon" size={17} />
                      <input
                        id="guest-drawer-second-phone"
                        type="tel" className="input" placeholder="84 000 0000 ou +351 …"
                        autoFocus={showSecondPhone && !guestForm.secondPhone}
                        value={guestForm.secondPhone ?? ""}
                        onChange={(e) => {
                          setShowSecondPhone(true); // so clearing it doesn't take the field away
                          setGuestForm((p) => ({ ...p, secondPhone: e.target.value }));
                        }}
                      />
                    </div>
                    <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", margin: "0.4rem 0 0" }}>Ex.: o da esposa ou do marido. O convite e as outras mensagens de WhatsApp vão para os dois números, e qualquer um pode responder.</p>
                  </div>
                )}

                <div className="field">
                  <label className="label" htmlFor="guest-drawer-count">Quantas pessoas</label>
                  <div className="input-wrap">
                    <Users className="input-icon" size={17} />
                    <CountInput
                      id="guest-drawer-count" className="input"
                      value={guestForm.count}
                      onChange={(count) => setGuestForm((p) => ({ ...p, count }))}
                    />
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", margin: "0.4rem 0 0" }}>Incluindo o convidado (ex.: 2 para um casal).</p>
                  {/* Two numbers usually means two people; suggested, never changed for them. */}
                  {!!guestForm.secondPhone?.trim() && guestForm.count === 1 && (
                    <button
                      type="button"
                      onClick={() => setGuestForm((p) => ({ ...p, count: 2 }))}
                      style={{ alignSelf: "flex-start", minHeight: 44, background: "none", border: "none", padding: 0, color: "hsl(var(--p))", fontWeight: 700, fontSize: "0.82rem", cursor: "pointer" }}
                    >
                      São duas pessoas? Mudar para 2
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="guest-drawer-more"
                  aria-expanded={showMore}
                  onClick={() => setShowMore((v) => !v)}
                >
                  <span style={{ fontWeight: 700 }}>Mais opções</span>
                  <span className="guest-drawer-more-summary">{moreSummary || (tables.length > 0 ? "grupo, mesa, link, mensagem" : "grupo, link, mensagem")}</span>
                  <ChevronDown size={16} style={{ flexShrink: 0, transform: showMore ? "rotate(180deg)" : undefined, transition: "transform 0.15s ease" }} />
                </button>
                {showMore && (
                  <GuestMoreOptions
                    guestForm={guestForm}
                    setGuestForm={setGuestForm}
                    savedSlug={guest?.slug}
                    isEdit={isEdit}
                    eventSlug={eventSlug}
                    textColours={textColours}
                    tables={tables}
                    groups={groups}
                    suggestedNames={suggestedNames}
                    onManageGroups={onManageGroups}
                    companionSlots={companionSlots}
                    companions={companions}
                    fewerComing={fewerComing}
                  />
                )}
                {isEdit && (
                  <GuestImageField
                    testId="guest-drawer-invite-image"
                    label="Convite em Imagem"
                    description={`O convite deste convidado numa só imagem, com o seu nome e o seu link. ${onResendInvite ? "Pode ir com as mensagens de WhatsApp, ou guarde-a" : "Guarde-a"} para enviar ou imprimir.`}
                    src={guestImageSrc("invite-image")}
                    preview={{ alt: `Convite em imagem para ${guest!.name}`, linkLabel: "Ver o convite em imagem em tamanho real", testId: "invite-image-preview" }}
                    send={onResendInvite && guest!.status === "PENDING" && guest!.phone ? {
                      onSend: onResendInvite,
                      label: reached ? "Reenviar convite por WhatsApp" : "Enviar convite por WhatsApp",
                      title: "Envia outra vez o convite, com a imagem e os botões para responder, em vez do lembrete",
                      testId: "guest-drawer-resend-invite",
                    } : undefined}
                  />
                )}
                {isEdit && (
                  <GuestImageField
                    testId="guest-drawer-card"
                    label="Cartão de Confirmação"
                    description="O convite personalizado deste convidado, para guardar ou imprimir."
                    note={guest!.status !== "CONFIRMED" && (
                      <p data-testid="guest-drawer-card-unconfirmed" style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", fontStyle: "italic", margin: "0 0 0.6rem", lineHeight: 1.4 }}>
                        Este convidado ainda não confirmou no convite, mas o cartão diz &quot;Presença confirmada&quot;. Imprima-o se ele confirmou de outra forma.
                      </p>
                    )}
                    src={guestImageSrc("rsvp-card")}
                    send={onResendRsvpReply && answered && guest!.phone ? {
                      onSend: onResendRsvpReply,
                      label: guest!.status === "CONFIRMED" ? "Reenviar confirmação por WhatsApp" : "Reenviar resposta por WhatsApp",
                      title: "Envia outra vez a mensagem que o convidado recebeu quando respondeu ao convite",
                      testId: "guest-drawer-resend-rsvp",
                    } : undefined}
                  />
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
                      Remover da lista
                    </h3>
                    <p style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", margin: "0 0 0.85rem", lineHeight: 1.4 }}>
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
                      <Trash2 size={14} /> Remover convidado
                    </button>
                  </div>
                )}
              </form>
            ) : (
              <GuestMessageHistory logs={guestLogs} loading={loadingHistory} />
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
                style={{ flex: "1 1 8rem" }}
              >
                <WhatsAppIcon size={17} /> Enviar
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
              <span>{isEdit ? "Guardar alterações" : "Adicionar Convidado"}</span>
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
