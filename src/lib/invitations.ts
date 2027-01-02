/**
 * The client-side data API: fetch() wrappers around the app's routes (never
 * Prisma). The data shapes live in ./invitation-model and are re-exported
 * here, so "@/lib/invitations" stays the one place to import both from.
 */
import { DEMO_INVITATIONS_BY_ID, addDemoMessage, getDemoMessages, isDemoInvitationId, upcomingDemo } from './demo-invitations';
import { DEFAULT_STORY } from './default-words';
import { fetchJsonOr, fetchJsonOrThrow, fetchOk, fetchResult, jsonRequest } from './api-fetch';
import type {
  CloneInvitationOptions,
  Guest,
  GuestBatchAction,
  GuestGroup,
  Invitation,
  InvitationListItem,
  Message,
  QueuedRsvpReply,
  SentMessage,
  Table,
} from './invitation-model';

export type * from './invitation-model';

// ── Invitations ──────────────────────────────────────────────────────────────

export function getInvitations(): Promise<InvitationListItem[]> {
  return fetchJsonOr("/api/invitations", []);
}

export async function getInvitation(id: string): Promise<Invitation | null> {
  if (isDemoInvitationId(id)) return DEMO_INVITATIONS_BY_ID[id] ? upcomingDemo(DEMO_INVITATIONS_BY_ID[id]) : null;
  return fetchJsonOr(`/api/invitations/${id}`, null);
}

/** Saves the whole invitation but its link (`slug`), which only its own form in Avançado changes: a page left open must not put an old one back. */
export function saveInvitation(inv: Invitation): Promise<Invitation | null> {
  return fetchJsonOr(`/api/invitations/${inv.id}`, null, jsonRequest("PUT", { ...inv, slug: undefined }));
}

/** Saves the invitation (or only the fields given), or says why the server refused (e.g. publishing without a plan, src/lib/plan-limits.ts). */
export function saveInvitationResult(inv: Pick<Invitation, "id"> & Partial<Invitation>): Promise<{ invitation: Invitation } | { error: string }> {
  return fetchResult(`/api/invitations/${inv.id}`, jsonRequest("PUT", inv), "Não foi possível guardar o convite. Tente novamente.", (invitation: Invitation) => ({ invitation }));
}

export function deleteInvitation(id: string): Promise<boolean> {
  return fetchOk(`/api/invitations/${id}`, { method: "DELETE" });
}

/** What a new invitation starts with, before `data` overrides it. */
export function newInvitationDefaults(data: Partial<Invitation>) {
  return {
    title: `${data.groomName || 'Noivo'} & ${data.brideName || 'Noiva'}`,
    brideName: 'Noiva',
    nameOrder: 'groom-first', // the same order everywhere, as in the title
    welcomeText: 'Convidam-vos para o',
    parentsText: 'Com a bênção de Deus e de',
    groomName: 'Noivo',
    brideFather: '',
    brideMother: '',
    groomFather: '',
    groomMother: '',
    brideImage: 'https://images.unsplash.com/photo-1549417229-aa67d3263c09?q=80&w=2070',
    groomImage: 'https://images.unsplash.com/photo-1550005814-239401968846?q=80&w=2070',
    status: 'DRAFT',
    templateId: 'vitana',
    registryItems: [],
    registryAccounts: [],
    showCountdown: true,
    showGuestbook: true,
    showGallery: true,
    galleryImages: [
      { url: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1974" },
      { url: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070" },
      { url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2069" }
    ],
    showStory: true,
    storyTitle: 'Nossa História',
    storyContent: DEFAULT_STORY,
    storyImage: 'https://images.unsplash.com/photo-1519225495810-75123329584b?q=80&w=1974',
    showProgram: true,
    programItems: [
      // No places: a made-up venue would send the guests there.
      // The three of a wedding in Mozambique; the couple's own order follows
      // from the hours they put (PlaceStep).
      { id: '1', time: '10:00', title: 'Cerimónia Religiosa', location: '' },
      { id: '2', time: '12:00', title: 'Cerimónia Civil', location: '' },
      { id: '3', time: '14:00', title: 'Copo de Água', location: '' }
    ],
    showRegistry: false,
    // No default music URL — couples should upload their own
    splashImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070',
    showSplash: true,
    splashStyle: 'envelope',
    showSeating: false,
    // Video is off by default — couples enable it explicitly
    showVideo: false,
    videoUrl: undefined,
    coupleTitle: 'Dois Caminhos, Um Destino',
    coupleSubtitle: 'Onde o amor se une para sempre',
  };
}

/** Logs a failed create/copy before letting the caller show its message. */
async function logged<T>(label: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    console.error(`${label} failed:`, error);
    throw error;
  }
}

export function createInvitation(data: Partial<Invitation>): Promise<Invitation | null> {
  const payload = { ...newInvitationDefaults(data), ...data };
  return logged("createInvitation", () =>
    fetchJsonOrThrow("/api/invitations", jsonRequest("POST", payload), (status) => `Erro ao criar convite: HTTP ${status}`));
}

export function cloneInvitation(id: string, options: CloneInvitationOptions = {}): Promise<Invitation | null> {
  return logged("cloneInvitation", () =>
    fetchJsonOrThrow(`/api/invitations/${id}/clone`, jsonRequest("POST", options), (status) => `Erro ao duplicar convite: HTTP ${status}`));
}

/** Creates a new, real invitation seeded from a public demo (a key of
 * DEMO_INVITATIONS, e.g. "demo-onyx") — see POST /api/invitations/from-demo/[slug]. */
export function cloneDemoInvitation(demoSlug: string): Promise<Invitation | null> {
  return logged("cloneDemoInvitation", () =>
    fetchJsonOrThrow(`/api/invitations/from-demo/${demoSlug}`, { method: "POST" }, (status) => `Erro ao criar convite a partir do modelo: HTTP ${status}`));
}

// ── Guests ───────────────────────────────────────────────────────────────────

export async function getGuests(invitationId: string): Promise<Guest[]> {
  if (isDemoInvitationId(invitationId)) {
    return [
      { id: 'g1', invitationId, name: 'Ana Silva', count: 2, status: 'CONFIRMED', tableId: 'table-family' },
      { id: 'g2', invitationId, name: 'João Santos', count: 1, status: 'PENDING', tableId: 'table-family' }
    ];
  }
  return fetchJsonOr(`/api/guests?invitationId=${invitationId}`, []);
}

/** Creates the guest (no id) or updates it; throws with the server's message on failure. */
export function saveGuest(guest: Guest): Promise<Guest | null> {
  const isUpdate = !!guest.id;
  const url = isUpdate ? `/api/guests/${guest.id}` : "/api/guests";
  return fetchJsonOrThrow(url, jsonRequest(isUpdate ? "PUT" : "POST", guest), (status) => `Erro ao salvar convidado (status ${status})`);
}

export function deleteGuest(id: string): Promise<boolean> {
  return fetchOk(`/api/guests/${id}`, { method: "DELETE" });
}

/** Applies one change to many guests in a single request. Returns how many changed; throws on failure. */
export async function batchUpdateGuests(invitationId: string, guestIds: string[], change: GuestBatchAction): Promise<number> {
  const { updated } = await fetchJsonOrThrow<{ updated: number }>(
    "/api/guests/batch",
    jsonRequest("POST", { invitationId, guestIds, ...change }),
    () => "Não foi possível atualizar os convidados. Tente novamente.",
  );
  return updated;
}

// ── Messages ─────────────────────────────────────────────────────────────────

export async function getMessages(invitationId: string): Promise<Message[]> {
  if (isDemoInvitationId(invitationId)) return getDemoMessages(invitationId);
  if (invitationId === "preview") return []; // not created yet (src/lib/new-invitation.ts), so it has no mural
  return fetchJsonOr(`/api/messages?invitationId=${invitationId}`, []);
}

export async function addMessage(data: Omit<Message, 'id' | 'createdAt' | 'approved'> & { guestId?: string }): Promise<Message | null> {
  if (isDemoInvitationId(data.invitationId)) return addDemoMessage(data.invitationId, data.author, data.content);
  return fetchJsonOr("/api/messages", null, jsonRequest("POST", data));
}

export function deleteMessage(id: string): Promise<boolean> {
  return fetchOk(`/api/messages/${id}`, { method: "DELETE" });
}

/** Approves the given waiting messages (all waiting ones without ids) in one request. Returns how many; throws on failure. */
export async function approveMessages(invitationId: string, messageIds?: string[]): Promise<number> {
  const res = await fetch("/api/messages/approve", jsonRequest("POST", { invitationId, messageIds }));
  if (!res.ok) throw new Error("Não foi possível aprovar as mensagens. Tente novamente.");
  const { updated } = await res.json();
  return updated;
}

export function updateMessage(id: string, data: Partial<Message>): Promise<Message | null> {
  return fetchJsonOr(`/api/messages/${id}`, null, jsonRequest("PATCH", data));
}

// ── Tables ───────────────────────────────────────────────────────────────────

export async function getTables(invitationId: string): Promise<Table[]> {
  if (isDemoInvitationId(invitationId)) {
    return [{ id: 'table-family', invitationId, name: 'Família & Amigos', capacity: 10, seated: 7 }];
  }
  return fetchJsonOr(`/api/tables?invitationId=${invitationId}`, []);
}

export function saveTable(table: Table): Promise<Table | null> {
  const isUpdate = !!table.id;
  const url = isUpdate ? `/api/tables/${table.id}` : "/api/tables";
  return fetchJsonOr(url, null, jsonRequest(isUpdate ? "PUT" : "POST", table));
}

export function deleteTable(id: string): Promise<boolean> {
  return fetchOk(`/api/tables/${id}`, { method: "DELETE" });
}

// ── Guest groups ─────────────────────────────────────────────────────────────

export async function getGuestGroups(invitationId: string): Promise<GuestGroup[]> {
  if (isDemoInvitationId(invitationId)) return [];
  return fetchJsonOr(`/api/groups?invitationId=${invitationId}`, []);
}

function groupRequest<T>(url: string, init: RequestInit): Promise<T> {
  return fetchJsonOrThrow(url, init, (status) => `Erro ao guardar grupo (status ${status})`);
}

/** Throws with the server's message (e.g. a duplicate name) on failure. */
export function createGuestGroup(invitationId: string, name: string): Promise<GuestGroup> {
  return groupRequest("/api/groups", jsonRequest("POST", { invitationId, name }));
}

/** Throws with the server's message (e.g. a duplicate name) on failure. */
export function renameGuestGroup(id: string, name: string): Promise<GuestGroup> {
  return groupRequest(`/api/groups/${id}`, jsonRequest("PUT", { name }));
}

/** Deletes the group; its guests stay, ungrouped. */
export async function deleteGuestGroup(id: string): Promise<void> {
  await groupRequest(`/api/groups/${id}`, { method: "DELETE" });
}

/** Puts every guest in `guestIds` into `groupId` (null = no group). Returns how many were updated. */
export async function assignGuestGroup(invitationId: string, guestIds: string[], groupId: string | null): Promise<number> {
  const { updated } = await groupRequest<{ updated: number }>("/api/groups/assign", jsonRequest("POST", { invitationId, guestIds, groupId }));
  return updated;
}

// ── Outbound messages ────────────────────────────────────────────────────────

export function getSentMessages(invitationId: string): Promise<SentMessage[]> {
  return fetchJsonOr(`/api/invitations/${invitationId}/sent-messages`, []);
}

export function getQueuedRsvpReplies(invitationId: string): Promise<QueuedRsvpReply[]> {
  return fetchJsonOr(`/api/invitations/${invitationId}/rsvp-replies`, []);
}

/** Starts sending the waiting replies now; false if WhatsApp is still down. */
export function sendQueuedRsvpReplies(invitationId: string): Promise<boolean> {
  return fetchOk(`/api/invitations/${invitationId}/rsvp-replies`, { method: "POST" });
}

/** Resends one guest the reply to their answer, or says why it couldn't. */
export function resendRsvpReply(guestId: string): Promise<{ outcome: "sent" | "failed" | "queued" } | { error: string }> {
  return fetchResult(`/api/guests/${guestId}/rsvp-reply`, { method: "POST" }, "Não foi possível reenviar a confirmação.",
    (body: { outcome: "sent" | "failed" | "queued" }) => ({ outcome: body.outcome }));
}

/** Queues the reply to each guest's answer again, to go out with pauses between them. */
export function resendRsvpReplies(invitationId: string, guestIds: string[]): Promise<{ queued: number; sending: boolean } | { error: string }> {
  return fetchResult(`/api/invitations/${invitationId}/rsvp-replies/resend`, jsonRequest("POST", { guestIds }), "Não foi possível reenviar as confirmações.",
    (body: { queued: number; sending: boolean }) => ({ queued: body.queued, sending: body.sending }));
}

/** A WhatsApp send through POST /api/guests/[id]/notify, with the server's reason when it fails. */
function notifyGuest(guestId: string, options: Record<string, unknown>, fallbackError: string): Promise<{ ok: true } | { error: string }> {
  return fetchResult(`/api/guests/${guestId}/notify`, jsonRequest("POST", { channel: "WHATSAPP", ...options }), fallbackError,
    () => ({ ok: true as const }));
}

/** WhatsApps a guest who hasn't answered the invitation again, with its
 * image and buttons, even after they were reached (the drawer's "Reenviar convite"). */
export function resendInvitation(guestId: string): Promise<{ ok: true } | { error: string }> {
  return notifyGuest(guestId, { resendInvite: true }, "Não foi possível reenviar o convite.");
}

/** WhatsApps a guest the gift-list message (the vitana_lista_presentes template). */
export function sendRegistryMessage(guestId: string): Promise<{ ok: true } | { error: string }> {
  return notifyGuest(guestId, { kind: "registry" }, "Não foi possível enviar a lista de presentes.");
}

/** Sends a guest the post-wedding thank-you now (Mensagens › Confirmados, "Enviar agora"). */
export function sendThankYouMessage(guestId: string): Promise<{ ok: true } | { error: string }> {
  return notifyGuest(guestId, { kind: "thank-you" }, "Não foi possível enviar o agradecimento.");
}

/** Sends (WhatsApp: the approved template that fits the guest) or records
 * (MANUAL: `message`, sent by hand) a message to a guest. */
export function logSentMessage(guestId: string, channel: 'WHATSAPP' | 'MANUAL', message = ""): Promise<boolean> {
  return fetchOk(`/api/guests/${guestId}/notify`, jsonRequest("POST", { channel, message }));
}

// ── Retention ────────────────────────────────────────────────────────────────

/**
 * When the owner's invitation will be deleted after its event
 * (src/lib/retention.ts), or null when it won't be. Null on any error too:
 * the notice then just doesn't show.
 */
export async function getRetentionDate(invitationId: string): Promise<string | null> {
  const data = await fetchJsonOr<{ deletesOn?: unknown } | null>(`/api/invitations/${invitationId}/retention`, null);
  return typeof data?.deletesOn === "string" ? data.deletesOn : null;
}
