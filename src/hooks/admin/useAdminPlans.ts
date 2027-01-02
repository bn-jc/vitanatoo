"use client";
import { useCallback, useEffect, useState } from "react";
import type { ConfirmChange } from "@/components/ui/ConfirmModal";
import type { PlanOffer } from "@/lib/plan-offer";
import { formatMeticais, type PlanInfo } from "@/lib/plans";

/** A plan as /admin lists it: how many invitations, and accounts of their own, have it too, and its price in the offer running now. */
export type AdminPlan = PlanInfo & { customers: number; invitations: number; offerPrice?: number | null };

/** The fields /admin's plan form edits, as typed (numbers as text, features one per line). */
export interface PlanDraft {
  name: string;
  audience: string;
  features: string;
  price: string;
  priceMax: string;
  priceFrom: boolean;
  guestLimit: string;
  invitationLimit: string;
  eventType: "" | "wedding" | "birthday";
  highlighted: boolean;
  isPublic: boolean;
}

export const EMPTY_PLAN_DRAFT: PlanDraft = {
  name: "", audience: "", features: "", price: "", priceMax: "", priceFrom: false,
  guestLimit: "", invitationLimit: "1", eventType: "wedding", highlighted: false, isPublic: true,
};

export function draftFromPlan(p: PlanInfo): PlanDraft {
  return {
    name: p.name,
    audience: p.audience,
    features: p.features.join("\n"),
    price: String(p.price),
    priceMax: p.priceMax === null ? "" : String(p.priceMax),
    priceFrom: p.priceFrom,
    guestLimit: p.guestLimit === null ? "" : String(p.guestLimit),
    invitationLimit: p.invitationLimit === null ? "" : String(p.invitationLimit),
    eventType: p.eventType ?? "",
    highlighted: p.highlighted,
    isPublic: p.isPublic,
  };
}

const EVENT_TYPES = { "": "Qualquer evento", wedding: "Só casamentos", birthday: "Só aniversários" } as const;
const DRAFT_FIELDS: { label: string; text: (d: PlanDraft) => string }[] = [
  { label: "Nome", text: (d) => d.name.trim() || "Vazio" },
  { label: "Para quem", text: (d) => d.audience.trim() || "Vazio" },
  { label: "Tipo de evento", text: (d) => EVENT_TYPES[d.eventType] },
  { label: "Preço", text: (d) => `${d.priceFrom && !d.priceMax ? "A partir de " : ""}${formatMeticais(Number(d.price))}${d.priceMax ? ` a ${formatMeticais(Number(d.priceMax))}` : ""} MZN` },
  { label: "Pessoas por convite", text: (d) => d.guestLimit ? formatMeticais(Number(d.guestLimit)) : "Sem limite" },
  { label: "Convites por conta", text: (d) => d.invitationLimit ? formatMeticais(Number(d.invitationLimit)) : "Sem limite" },
  { label: "O que inclui", text: (d) => d.features.split("\n").map((f) => f.trim()).filter(Boolean).join("\n") || "Nada" },
  { label: "Em destaque", text: (d) => d.highlighted ? "Sim" : "Não" },
  { label: "Na página inicial", text: (d) => d.isPublic ? "Aparece" : "Escondido" },
];

/** What saving a plan's form would change, to confirm first. */
export function planChanges(before: PlanDraft, after: PlanDraft): ConfirmChange[] {
  return DRAFT_FIELDS.map(({ label, text }) => ({ label, from: text(before), to: text(after) })).filter((c) => c.from !== c.to);
}

/** The body POST/PUT /api/admin/plans takes; the server checks it (parsePlanInput). */
export function draftToBody(d: PlanDraft): Record<string, unknown> {
  return {
    name: d.name,
    audience: d.audience,
    features: d.features,
    price: d.price,
    priceMax: d.priceMax || null,
    priceFrom: d.priceFrom,
    guestLimit: d.guestLimit || null,
    invitationLimit: d.invitationLimit || null,
    eventType: d.eventType || null,
    highlighted: d.highlighted,
    isPublic: d.isPublic,
  };
}

async function call(url: string, method: string, body?: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, data: { error: "Ocorreu um erro de rede." } };
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/** /admin's price plans: the list, and creating, changing, reordering and deleting them. */
export function useAdminPlans() {
  const [plans, setPlans] = useState<AdminPlan[] | null>(null);
  const [offer, setOffer] = useState<PlanOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let current = true;
    call("/api/admin/plans", "GET").then(({ ok, data }) => {
      if (!current) return;
      if (ok) { setPlans(data.plans as AdminPlan[]); setOffer((data.offer as PlanOffer | undefined) ?? null); setError(null); }
      else setError((data.error as string) ?? "Erro ao carregar os planos.");
    });
    return () => { current = false; };
  }, [version]);

  /** Saves a plan (new without an id); returns the error to show, or null. */
  const save = async (draft: PlanDraft, id?: string): Promise<string | null> => {
    const { ok, data } = await call(id ? `/api/admin/plans/${id}` : "/api/admin/plans", id ? "PUT" : "POST", draftToBody(draft));
    if (!ok) return (data.error as string) ?? "Erro ao guardar o plano.";
    reload();
    return null;
  };

  const remove = async (id: string): Promise<string | null> => {
    const { ok, data } = await call(`/api/admin/plans/${id}`, "DELETE");
    if (!ok) return (data.error as string) ?? "Erro ao apagar o plano.";
    reload();
    return null;
  };

  /** Saves the landing page's order of the plans, given every plan's id in it. */
  const reorder = async (ids: string[]): Promise<string | null> => {
    if (!plans) return null;
    const order = ids.flatMap((id) => plans.find((p) => p.id === id) ?? []);
    setPlans(order);
    const results = await Promise.all(order.map((p, position) => (p.position === position ? null : call(`/api/admin/plans/${p.id}`, "PUT", { position }))));
    reload();
    return results.some((r) => r && !r.ok) ? "Erro ao mudar a ordem dos planos." : null;
  };

  /** Sets the offer on the prices, or ends it with null; returns the error to show, or null. */
  const saveOffer = async (next: PlanOffer | null): Promise<string | null> => {
    const { ok, data } = await call("/api/admin/plan-offer", next ? "PUT" : "DELETE", next ?? undefined);
    if (!ok) return (data.error as string) ?? "Erro ao guardar a oferta.";
    setOffer(next);
    reload();
    return null;
  };

  return { plans, offer, error, reload, save, remove, reorder, saveOffer };
}

/** Takes away an account's own plan; returns the error to show, or null. */
export async function removeAccountPlan(customerId: string): Promise<string | null> {
  const { ok, data } = await call(`/api/admin/customers/${customerId}/plan`, "DELETE");
  return ok ? null : ((data.error as string) ?? "Erro ao retirar o plano.");
}

/** Gives an event its plan, or makes it an extra date of another; returns the error to show, or null. */
export async function setEventPlan(invitationId: string, body: { planId: string | null; extraGuests: number } | { extraDateOfId: string }): Promise<string | null> {
  const { ok, data } = await call(`/api/admin/invitations/${invitationId}/plan`, "PUT", body);
  return ok ? null : ((data.error as string) ?? "Erro ao guardar o plano.");
}
