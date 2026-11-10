"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Gift, Loader2, Send } from "lucide-react";
import type { Guest, Invitation } from "@/lib/invitations";
import { getRegistrySendState } from "@/lib/guests/registryMessage";
import { REGISTRY_STORE_MAX_LENGTH } from "@/lib/invite-options";
import { formatDate } from "@/lib/date-utils";

interface RegistryMessageCardProps {
  inv: Invitation;
  guests: Guest[];
  /** Saves the shop's name; false when it couldn't. */
  onSaveStore: (store: string) => Promise<boolean>;
  /** Sends the gift list to `pending` (after a confirmation). */
  onSend: (pending: Guest[], waiting: number) => void;
  /** The guest group the Messages tab is narrowed to, if any: `guests` are then only that group's. */
  groupName?: string;
}

function guestsPhrase(n: number): string {
  return `${n} convidado${n === 1 ? "" : "s"}`;
}

/**
 * The gift-list message in one place, at the top of Mensagens › Enviar: the
 * shop it names, whether it can go yet (and what's missing if not), who got
 * it, and one button for everyone who can get it and hasn't. The selection
 * bar's "Lista de presentes" stays for sending to a chosen few.
 */
export default function RegistryMessageCard({ inv, guests, onSaveStore, onSend, groupName }: RegistryMessageCardProps) {
  const state = getRegistrySendState(inv, guests);
  const store = inv.registryStore?.trim() ?? "";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(store);
  const [saving, setSaving] = useState(false);
  const showForm = editing || !store;

  const save = async () => {
    const value = draft.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      if (await onSaveStore(value)) setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const settingsLink = (label: string) => (
    <Link href={`/dashboard/${inv.id}/settings/registry#registry`} style={{ fontWeight: 700, color: "hsl(var(--p))", whiteSpace: "nowrap" }}>
      {label} ›
    </Link>
  );

  let status: ReactNode;
  let action: ReactNode = null;
  switch (state.kind) {
    case "no-store":
      status = "Indique a loja onde está a lista, para avisar os convidados por WhatsApp.";
      break;
    case "off":
      status = <>A lista está desligada no convite: ligue-a antes de avisar os convidados. {settingsLink("Ligar")}</>;
      break;
    case "not-revealed":
      status = <>A lista só aparece no convite a partir de {formatDate(state.date)}. Pode avisar os convidados a partir desse dia. {settingsLink("Mudar a data")}</>;
      break;
    case "ready": {
      const { pending, sent, waiting } = state;
      const sentLine = sent === 0 ? "" : pending.length > 0 ? `Já enviada a ${guestsPhrase(sent)}.` : `Já enviada a todos os que a podem receber (${guestsPhrase(sent)}).`;
      const waitingLine = waiting === 0 ? "" : `${guestsPhrase(waiting)} sem resposta ainda não ${waiting === 1 ? "recebeu" : "receberam"} o convite: envie-o primeiro.`;
      status = [sentLine, waitingLine].filter(Boolean).join(" ")
        || (pending.length > 0 ? "Pronta a enviar a quem confirmou ou já recebeu o convite." : "Ainda nenhum convidado a pode receber: só quem confirmou ou já recebeu o convite, com telemóvel.");
      if (pending.length > 0) {
        action = (
          <button type="button" className="btn btn-primary registry-card-send" style={{ color: "white", background: "hsl(var(--ok-fill))" }} onClick={() => onSend(pending, waiting)}>
            <Send size={16} /> Enviar a {guestsPhrase(pending.length)}{groupName ? ` de ${groupName}` : ""}
          </button>
        );
      }
      break;
    }
  }

  return (
    <section aria-labelledby="registry-card-title" className="glass registry-card">
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.85rem", flex: "1 1 22rem", minWidth: 0 }}>
        <span aria-hidden="true" style={{ flexShrink: 0, width: "2.4rem", height: "2.4rem", borderRadius: "0.8rem", display: "flex", alignItems: "center", justifyContent: "center", background: "hsl(var(--p) / 0.1)", color: "hsl(var(--p))" }}>
          <Gift size={18} />
        </span>
        <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <h3 id="registry-card-title" style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700 }}>Lista de presentes</h3>

          {showForm ? (
            <form
              onSubmit={(e) => { e.preventDefault(); save(); }}
              style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", marginTop: "0.15rem" }}
            >
              <input
                id="registry-card-store"
                aria-label="Loja da lista de presentes"
                type="text"
                className="input input-plain"
                maxLength={REGISTRY_STORE_MAX_LENGTH}
                placeholder="Loja, ex.: Casa das Loiças"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                style={{ flex: "1 1 12rem", minWidth: 0 }}
                autoFocus={editing}
              />
              <button type="submit" className="btn btn-primary" disabled={!draft.trim() || saving} style={{ color: "white" }}>
                {saving && <Loader2 className="spin" size={14} />} Guardar
              </button>
              {editing && store && (
                <button type="button" className="btn btn-ghost" onClick={() => { setDraft(store); setEditing(false); }}>Cancelar</button>
              )}
              {draft.trim() && (
                <p className="settings-hint" style={{ margin: 0, flexBasis: "100%" }}>
                  Os convidados vão ler: «…já se encontra disponível na <strong style={{ color: "hsl(var(--fg))" }}>{draft.trim()}</strong>, em nome dos noivos.»
                </p>
              )}
            </form>
          ) : (
            <p style={{ margin: 0, fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>
              Na <strong style={{ color: "hsl(var(--fg))" }}>{store}</strong>{" "}
              <button type="button" onClick={() => { setDraft(store); setEditing(true); }} style={{ background: "none", border: "none", padding: 0, font: "inherit", fontWeight: 700, color: "hsl(var(--p))", cursor: "pointer", textDecoration: "underline", textUnderlineOffset: "2px" }}>
                Alterar
              </button>
            </p>
          )}

          <p style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5, color: "hsl(var(--fg2))" }}>{status}</p>
        </div>
      </div>
      {/* One thing at a time: no send while the shop's name is being changed. */}
      {!showForm && action}
    </section>
  );
}
