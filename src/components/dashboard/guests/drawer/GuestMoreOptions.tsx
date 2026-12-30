"use client";
import React from "react";
import { Users, Tag, Link as LinkIcon } from "lucide-react";
import { type Table, type GuestGroup, type InviteColors } from "@/lib/invitations";
import { DEFAULT_GUEST_GROUP_NAMES, UNGROUPED_LABEL } from "@/lib/guests/groups";
import { slugifyName } from "@/lib/slug";
import { COMPANION_NAME_MAX_LENGTH } from "@/lib/companion-names";
import NameChipsInput from "@/components/ui/NameChipsInput";
import type { GuestFormValues } from "@/hooks/guests/useGuestCrud";
import RichTextArea from "@/components/ui/RichTextArea";

interface GuestMoreOptionsProps {
  /** The invitation's colours, for the personal message's "Cor" swatches. */
  textColours?: InviteColors;
  guestForm: GuestFormValues;
  setGuestForm: React.Dispatch<React.SetStateAction<GuestFormValues>>;
  /** The guest's current link slug in edit mode; undefined when creating. */
  savedSlug?: string | null;
  isEdit: boolean;
  eventSlug?: string;
  tables: Table[];
  groups: GuestGroup[];
  /** Group names to suggest for this type of event (suggestedGroupNames). */
  suggestedNames?: readonly string[];
  onManageGroups?: () => void;
  /** Room for companion names (one per other person coming) and the ones that fit. */
  companionSlots: number;
  companions: string[];
  /** "Quantos vêm", when fewer than invited; null = everyone. */
  fewerComing: number | null;
}

const HINT: React.CSSProperties = { fontSize: "0.75rem", color: "hsl(var(--fg2))", margin: "0.4rem 0 0" };

/** The drawer's "Mais opções": companions, how many come, group, table, personal message and link. */
export default function GuestMoreOptions({ textColours, guestForm, setGuestForm, savedSlug, isEdit, eventSlug, tables, groups, suggestedNames = DEFAULT_GUEST_GROUP_NAMES, onManageGroups, companionSlots, companions, fewerComing }: GuestMoreOptionsProps) {
  return (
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
                      <p style={HINT}>Com «Pedir os nomes dos acompanhantes» ligado nas definições, o convidado vê estes nomes ao confirmar e pode deixá-los, corrigi-los ou retirá-los.</p>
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
                      <p style={HINT}>Se confirmaram para menos pessoas do que o convite. Vazio: vêm todos.</p>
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
                    <p style={HINT}>
                      Ainda não há grupos (ex.: {suggestedNames[0]}, Amigos).{" "}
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

                {/* Nothing to choose until there are tables (the free plan has none). */}
                {tables.length > 0 && (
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
                    <p style={HINT}>
                      Para uma visão geral com arrastar-e-largar, use o separador &quot;Mesas&quot;.
                    </p>
                  </div>
                )}

                <div className="field">
                  <label htmlFor="guest-drawer-mensagem-personalizada-do-convite" className="label">Mensagem Personalizada do Convite (Opcional)</label>
                  <RichTextArea id="guest-drawer-mensagem-personalizada-do-convite" colors={textColours}
                    className="input"
                    rows={3}
                    style={{ borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", color: "hsl(var(--fg))", padding: "1rem 1.25rem", fontSize: "0.95rem", lineHeight: 1.45, resize: "vertical" }}
                    placeholder="Mensagem específica para este convidado. Deixe em branco para usar a mensagem padrão do convite."
                    value={guestForm.message}
                    onChange={(v) => setGuestForm((p) => ({ ...p, message: v }))}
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
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", margin: "0.4rem 0 0", wordBreak: "break-all" }}>
                    {eventSlug ? `${typeof window !== "undefined" ? window.location.host : ""}/${eventSlug}/` : "/"}
                    <strong>{slugifyName(guestForm.slug.trim() || guestForm.name, "...")}</strong>
                    {/* Every new or changed link gets a random code on the end
                        (generateUniqueGuestSlug()), so it can't be guessed. */}
                    {(!isEdit || slugifyName(guestForm.slug.trim()) !== savedSlug) && <strong>-xxxxxxxx</strong>}
                    {" — deixe em branco para gerar a partir do nome. Um código aleatório é adicionado no fim, para que ninguém adivinhe o link."}
                  </p>
                </div>

                  </div>
  );
}
